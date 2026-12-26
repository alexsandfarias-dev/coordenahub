import json

from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.test import TestCase

from modulos.distribuicao.models import Aula, Professor, Registro

Usuario = get_user_model()


def curso(i="c1", sigla="ADS"):
    return {"id": i, "sigla": sigla, "nome": "Análise", "periodos": 5}


def prof(i, nome, **k):
    return {"id": i, "nome": nome, "limite": None, "disponibilidade": [], "maxDias": None, "umTurno": False, "disciplinas": [], **k}


def aula(i, d, **k):
    return {"id": i, "turmaId": "t1", "disciplinaId": d, "professorId": None, "dia": None, "juntoDe": None, "salaId": None, **k}


class Base(TestCase):
    def setUp(self):
        self.ana, self.bia, self.leo = (Usuario.objects.create_user(n, password="senha-forte-9", papel=p, first_name=n.title()) for n, p in (("ana", "COORD"), ("bia", "COORD"), ("leo", "LEITURA")))
        self.client.force_login(self.ana)
        disc = [{"id": f"d{n}", "cursoId": "c1", "periodo": 1, "nome": f"Disciplina {n}", "ch": 66, "modalidade": "PRE", "matriz": ""} for n in (1, 2)]
        r = self.enviar({
            "cursos": {"criar": [curso()]}, "disciplinas": {"criar": disc}, "professores": {"criar": [prof("p1", "Um"), prof("p2", "Dois", limite=12.5)]},
            "turmas": {"criar": [{"id": "t1", "cursoId": "c1", "periodo": 1, "turno": "N", "numero": 1, "matriz": "", "salaId": None}]}, "aulas": {"criar": [aula("a1", "d1"), aula("a2", "d2")]},
        }, base=1)
        self.assertEqual(r.status_code, 200, r.content)
        self.rev = r.json()["revisao"]

    def enviar(self, mudancas, base=None, origem="aba-ana", usuario=None, descricao="teste"):
        if usuario:
            self.client.force_login(usuario)
        return self.client.post("/api/mudancas", json.dumps({"base": self.rev if base is None else base, "origem": origem, "descricao": descricao, "mudancas": mudancas}), content_type="application/json")


class Distribuicao(Base):
    def test_le_o_que_gravou(self):
        d = self.client.get("/api/dados").json()["dados"]
        self.assertEqual(d["professores"][1], prof("p2", "Dois", limite=12.5))
        self.assertEqual([a["id"] for a in d["aulas"]], ["a1", "a2"])
        self.assertEqual(self.client.get(f"/api/dados?desde={self.rev}").status_code, 204)
        self.assertEqual(self.client.get(f"/api/dados?desde={self.rev - 1}").status_code, 200)

    def test_pessoas_em_itens_diferentes_nao_se_atrapalham(self):
        self.assertEqual(self.enviar({"aulas": {"mudar": [aula("a1", "d1", professorId="p1", dia=1)]}}).status_code, 200)
        r = self.enviar({"aulas": {"mudar": [aula("a2", "d2", professorId="p2", dia=2)]}}, origem="aba-bia", usuario=self.bia)
        self.assertEqual(r.status_code, 200)
        self.assertEqual([a["professorId"] for a in r.json()["dados"]["aulas"]], ["p1", "p2"])

    def test_mesmo_item_recusa_o_segundo_e_devolve_o_atual(self):
        self.enviar({"aulas": {"mudar": [aula("a1", "d1", professorId="p1")]}})
        r = self.enviar({"aulas": {"mudar": [aula("a1", "d1", professorId="p2")]}, "professores": {"mudar": [prof("p2", "Outro nome")]}}, origem="aba-bia", usuario=self.bia)
        self.assertEqual(r.status_code, 409)
        self.assertIn("Ana mudou isso antes", r.json()["erro"])
        self.assertEqual(r.json()["dados"]["aulas"][0]["professorId"], "p1")
        self.assertEqual(Professor.objects.get(pk="p2").nome, "Dois")  # tudo ou nada

    def test_a_mesma_aba_pode_mudar_em_sequencia(self):
        for p in ("p1", "p2", None):
            self.assertEqual(self.enviar({"aulas": {"mudar": [aula("a1", "d1", professorId=p)]}}).status_code, 200)

    def test_atribuir_a_professor_que_outra_pessoa_excluiu(self):
        self.assertEqual(self.enviar({"professores": {"excluir": ["p1"]}}).status_code, 200)
        r = self.enviar({"aulas": {"mudar": [aula("a1", "d1", professorId="p1")]}}, origem="aba-bia", usuario=self.bia)
        self.assertEqual(r.status_code, 409)
        self.assertIsNone(Aula.objects.get(pk="a1").professor_id)

    def test_excluir_professor_que_acabou_de_receber_aula(self):
        self.enviar({"aulas": {"mudar": [aula("a1", "d1", professorId="p1")]}})
        self.assertEqual(self.enviar({"professores": {"excluir": ["p1"]}}, origem="aba-bia", usuario=self.bia).status_code, 409)
        self.assertTrue(Professor.objects.filter(pk="p1").exists())

    def test_mudar_item_excluido_nao_o_ressuscita(self):
        self.enviar({"professores": {"excluir": ["p1"]}})
        self.assertEqual(self.enviar({"professores": {"mudar": [prof("p1", "Volta")]}}, origem="aba-bia", usuario=self.bia).status_code, 409)

    def test_substituir_tudo(self):
        r = self.enviar({"cursos": {"criar": [curso("c2", "SIS")], "excluir": ["c1"]}, "disciplinas": {"excluir": ["d1", "d2"]}, "professores": {"excluir": ["p1", "p2"]}, "turmas": {"excluir": ["t1"]}, "aulas": {"excluir": ["a1", "a2"]}})
        self.assertEqual(r.status_code, 200)
        self.assertEqual([c["id"] for c in r.json()["dados"]["cursos"]], ["c2"])

    def test_versao_guarda_e_devolve(self):
        v = {"id": "v1", "nome": "Versão A", "quando": "2026-12-26T20:00:00Z", "itens": [["a1", "p1", 2, None, None], ["a2", None, None, "a1", None]]}
        self.assertEqual(self.enviar({"versoes": {"criar": [v]}}).json()["dados"]["versoes"], [v])
        self.assertEqual(self.enviar({"versoes": {"criar": [{**v, "id": "v2", "itens": [["a1", "p1", 9, None, None]]}]}}).status_code, 400)
        self.assertEqual(self.enviar({"versoes": {"excluir": ["v1"]}}).json()["dados"]["versoes"], [])

    def test_recusa_valores_ruins(self):
        ruins = [
            {"aulas": {"mudar": [aula("a1", "d1", dia=9)]}}, {"aulas": {"mudar": [aula("a1", "d1", dia="1")]}}, {"professores": {"criar": [prof("x", "")]}},
            {"professores": {"criar": [prof("x", "X", limite=99)]}}, {"professores": {"criar": [prof("x", "X", maxDias=7)]}}, {"professores": {"criar": [prof("x", "X", umTurno="sim")]}}, {"professores": {"criar": [prof("x", "X", disponibilidade=["Z9"])]}}, {"professores": {"criar": [prof("x", "X" * 200)]}},
            {"turmas": {"criar": [{"id": "t9", "cursoId": "c1", "periodo": 2, "turno": "N", "numero": 1, "matriz": "x" * 21, "salaId": None}]}},
            {"professores": {"criar": [{"id": "x"}]}}, {"usuarios": {"criar": []}}, {"config": {"contam": ["XYZ"], "dispensados": []}}, {"aulas": [1]}, {"aulas": {"mudar": [aula("a1", "d1", juntoDe="a2", dia=1)]}},
        ]
        for m in ruins:
            self.assertEqual(self.enviar(m).status_code, 400, m)
        self.assertEqual(self.client.post("/api/mudancas", "oi", content_type="application/json").status_code, 400)

    def test_historico_guarda_quem_e_o_valor_anterior(self):
        self.enviar({"aulas": {"mudar": [aula("a1", "d1", professorId="p1")]}}, descricao="Disciplina 1: Um.")
        r = Registro.objects.first()
        self.assertEqual((r.usuario, r.antes["aulas"][0]["professorId"], r.depois["aulas"][0]["professorId"]), (self.ana, None, "p1"))
        i = self.client.get("/api/historico").json()["itens"][0]
        self.assertEqual((i["quem"], i["texto"]), ("Ana", "Disciplina 1: Um."))


class Acesso(Base):
    def test_sem_entrar(self):
        self.client.logout()
        for u in ("/api/dados", "/api/historico"):
            self.assertEqual(self.client.get(u).status_code, 401, u)
        self.assertEqual(self.enviar({}).status_code, 401)
        self.assertRedirects(self.client.get("/"), "/entrar/?next=/", fetch_redirect_response=False)

    def test_leitura_nao_grava(self):
        self.assertEqual(self.enviar({"professores": {"excluir": ["p1"]}}, usuario=self.leo).status_code, 403)
        self.assertEqual(self.client.get("/api/dados").json()["usuario"]["edita"], False)

    def test_csrf_obrigatorio(self):
        c = self.client_class(enforce_csrf_checks=True)
        c.force_login(self.ana)
        self.assertEqual(c.post("/api/mudancas", "{}", content_type="application/json").status_code, 403)

    def test_bloqueia_depois_de_oito_erros(self):
        self.client.logout()
        for _ in range(8):
            self.assertEqual(self.client.post("/entrar/", {"username": "Ana", "password": "x"}).status_code, 200)
        self.assertEqual(self.client.post("/entrar/", {"username": "ana", "password": "senha-forte-9"}).status_code, 429)
        self.assertEqual(self.client.post("/entrar/", {"username": "bia", "password": "senha-forte-9"}).status_code, 302)

    def test_senha_provisoria_precisa_ser_trocada(self):
        from io import StringIO
        s = StringIO()
        call_command("criar_acesso", "aline", "Aline", stdout=s)
        senha = s.getvalue().split("provisória: ")[1].split()[0]
        self.client.logout()
        self.client.post("/entrar/", {"username": "aline", "password": senha})
        self.assertRedirects(self.client.get("/"), "/senha/")
        self.client.post("/senha/", {"old_password": senha, "new_password1": "manaus-rio-negro", "new_password2": "manaus-rio-negro"})
        self.assertFalse(Usuario.objects.get(username="aline").trocar_senha)
        self.assertEqual(self.client.get("/api/dados").status_code, 200)
