"""Leitura e gravação da distribuição. Todas as alterações passam por `aplicar`."""
from django.core.exceptions import PermissionDenied, ValidationError
from django.db import DataError, IntegrityError, connection, transaction

from .models import MODALIDADES, Aula, Curso, Disciplina, Professor, Quadro, Registro, Sala, Turma, Versao

# coleção -> (modelo, {campo nas telas: campo no banco})
COLECOES = {
    "cursos": (Curso, {"sigla": "sigla", "nome": "nome", "periodos": "periodos"}),
    "disciplinas": (Disciplina, {"cursoId": "curso_id", "periodo": "periodo", "nome": "nome", "ch": "ch", "modalidade": "modalidade", "matriz": "matriz"}),
    "professores": (Professor, {"nome": "nome", "limite": "limite", "disponibilidade": "disponibilidade", "maxDias": "max_dias", "umTurno": "um_turno", "disciplinas": "disciplinas"}),
    "salas": (Sala, {"nome": "nome"}),
    "turmas": (Turma, {"cursoId": "curso_id", "periodo": "periodo", "turno": "turno", "numero": "numero", "matriz": "matriz", "salaId": "sala_id"}),
    "aulas": (Aula, {"turmaId": "turma_id", "disciplinaId": "disciplina_id", "professorId": "professor_id", "dia": "dia", "juntoDe": "junto_de_id", "salaId": "sala_id"}),
    "versoes": (Versao, {"nome": "nome", "quando": "quando", "itens": "itens"}),
}
CASAS = {f"{t}{d}" for t in "MN" for d in range(1, 7)}
ANULAVEIS = {"limite", "maxDias", "professorId", "dia", "juntoDe", "salaId"}
INTEIROS = {"periodos", "periodo", "ch", "numero", "dia"}


class Conflito(Exception):
    """Outra pessoa mudou o mesmo item depois da última leitura."""


def quadro():
    return Quadro.objects.get_or_create(pk=1, defaults={"contam": ["PRE", "EXT", "EST", "TCC"]})[0]


def _item(obj, campos):
    return {"id": obj.id, **{tela: getattr(obj, banco) for tela, banco in campos.items()}}


def ler():
    q = quadro()
    return q.revisao, {
        "versao": 2, "semestre": q.semestre, "contam": q.contam, "dispensados": q.dispensados,
        **{nome: [_item(o, campos) for o in modelo.objects.all()] for nome, (modelo, campos) in COLECOES.items()},
    }


def _textos(lista, maximo, quantos=500):
    return isinstance(lista, list) and len(lista) <= quantos and all(isinstance(x, str) and 0 < len(x) <= maximo for x in lista)


def _itens(v):
    """[aula, professor, dia, junto de, sala], uma linha por aula."""
    texto = lambda x: isinstance(x, str) and 0 < len(x) <= 40
    return isinstance(v, list) and len(v) <= 20000 and all(
        isinstance(i, list) and len(i) == 5 and texto(i[0]) and (i[2] is None or (type(i[2]) is int and 1 <= i[2] <= 6)) and all(x is None or texto(x) for x in (i[1], i[3], i[4])) for i in v
    )


def _validar(nome, item, campos):
    if not isinstance(item, dict) or set(item) != {"id", *campos}:
        raise ValidationError(f"Formato inválido em {nome}.")
    if not isinstance(item["id"], str) or not 0 < len(item["id"]) <= 40:
        raise ValidationError("Identificador inválido.")
    for campo in campos:
        v = item[campo]
        if v is None:
            certo = campo in ANULAVEIS
        elif campo == "maxDias":
            certo = type(v) is int and 1 <= v <= 6
        elif campo == "itens":
            certo = _itens(v)
        elif campo == "umTurno":
            certo = type(v) is bool
        elif campo in INTEIROS:
            certo = type(v) is int and v > 0
        elif campo == "limite":
            certo = type(v) in (int, float) and 1 <= v <= 60
        elif campo == "disponibilidade":
            certo = _textos(v, 2, 12) and set(v) <= CASAS
        elif campo == "matriz":
            certo = isinstance(v, str) and len(v) <= 20 and "\x00" not in v
        elif campo == "disciplinas":
            certo = _textos(v, 160)
        else:
            certo = isinstance(v, str) and v.strip() != "" and "\x00" not in v
        if not certo:
            raise ValidationError(f"Valor inválido para {campo}.")
    return item


@transaction.atomic
def aplicar(usuario, *, base, origem, descricao, mudancas):
    """Grava um conjunto de alterações por inteiro ou nada."""
    if not usuario.edita:
        raise PermissionDenied("Seu acesso é só de leitura.")
    if not isinstance(mudancas, dict) or set(mudancas) - set(COLECOES) - {"config"}:
        raise ValidationError("Formato inválido.")
    quadro()
    q = Quadro.objects.select_for_update().get(pk=1)
    q.revisao += 1
    antes, depois = {}, {}

    def conferir(revisao, de):
        if revisao > base and de != origem:
            raise Conflito

    for nome, (modelo, campos) in COLECOES.items():
        parte = mudancas.get(nome) or {}
        if not isinstance(parte, dict) or set(parte) - {"criar", "mudar", "excluir"}:
            raise ValidationError("Formato inválido.")
        criar, mudar = ([_validar(nome, i, campos) for i in parte.get(k) or []] for k in ("criar", "mudar"))
        excluir = parte.get("excluir") or []
        if not (criar or mudar or excluir):
            continue
        if excluir and not _textos(excluir, 40, 20000):
            raise ValidationError("Formato inválido.")
        atuais = modelo.objects.in_bulk([i["id"] for i in mudar] + excluir)
        for i in mudar:
            if i["id"] not in atuais:
                raise Conflito  # outra pessoa excluiu
        for o in atuais.values():
            conferir(o.revisao, o.origem)
        antes[nome] = [_item(o, campos) for o in atuais.values()]
        depois[nome] = criar + mudar
        ordem = modelo.objects.order_by("-ordem").values_list("ordem", flat=True).first() or 0
        marcas = {"revisao": q.revisao, "origem": origem}
        novos = [modelo(id=i["id"], ordem=ordem + n, **marcas, **{b: i[t] for t, b in campos.items()}) for n, i in enumerate(criar, start=1)]
        # Uma exclusão com referência restante, ou um código repetido, aparece como erro do banco.
        modelo.objects.filter(id__in=excluir)._raw_delete(modelo.objects.db)
        for i in mudar:
            o = atuais[i["id"]]
            for t, b in campos.items():
                setattr(o, b, i[t])
            o.revisao, o.origem = q.revisao, origem
        if mudar:
            modelo.objects.bulk_update([atuais[i["id"]] for i in mudar], [*campos.values(), "revisao", "origem"], batch_size=200)
        modelo.objects.bulk_create(novos, batch_size=500)

    config = mudancas.get("config")
    if config:
        if not isinstance(config, dict) or set(config) != {"contam", "dispensados"} or not _textos(config["dispensados"], 140, 2000) or not _textos(config["contam"], 3, 5) or set(config["contam"]) - set(MODALIDADES):
            raise ValidationError("Configuração inválida.")
        conferir(q.revisao_config, q.origem_config)
        antes["config"] = {"contam": q.contam, "dispensados": q.dispensados}
        depois["config"] = config
        q.contam, q.dispensados = config["contam"], config["dispensados"]
        q.revisao_config, q.origem_config = q.revisao, origem
    q.save()
    Registro.objects.create(usuario=usuario, revisao=q.revisao, descricao=descricao, antes=antes, depois=depois)
    # Força agora a conferência das referências, que o PostgreSQL adiaria para o commit.
    with connection.cursor() as c:
        c.execute("SET CONSTRAINTS ALL IMMEDIATE")
        c.execute("SET CONSTRAINTS ALL DEFERRED")


def tentar(usuario, **k):
    """`aplicar`, traduzindo recusas do banco: referência a algo excluído ou código repetido por outra pessoa."""
    try:
        aplicar(usuario, **k)
    except IntegrityError as e:
        if getattr(e.__cause__, "sqlstate", "") in ("23503", "23505"):
            raise Conflito from e
        raise ValidationError("Algum valor está fora do permitido.") from e
    except DataError as e:
        raise ValidationError("Algum valor está fora do permitido.") from e
