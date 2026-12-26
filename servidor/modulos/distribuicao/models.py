"""As mesmas entidades que as telas usam. Os identificadores são criados pelo navegador."""
from django.conf import settings
from django.db import models
from django.db.models import CheckConstraint, Q, UniqueConstraint

MODALIDADES = ("PRE", "EAD", "EXT", "EST", "TCC")


class Quadro(models.Model):
    """Uma linha só: configuração e número da última alteração."""

    semestre = models.CharField(max_length=6, default="2027.1")
    contam = models.JSONField(default=list)
    dispensados = models.JSONField(default=list, blank=True)
    revisao = models.PositiveBigIntegerField(default=1)
    revisao_config = models.PositiveBigIntegerField(default=1)
    origem_config = models.CharField(max_length=40, blank=True)


class Item(models.Model):
    id = models.CharField(primary_key=True, max_length=40)
    ordem = models.BigIntegerField(default=0)
    # Última alteração e a aba do navegador que a fez: base da detecção de conflito.
    revisao = models.PositiveBigIntegerField(default=0)
    origem = models.CharField(max_length=40, blank=True)

    class Meta:
        abstract = True
        ordering = ["ordem", "id"]


def _fk(modelo, **k):
    # As exclusões chegam explícitas; o banco confere as referências no fim da transação.
    return models.ForeignKey(modelo, on_delete=models.DO_NOTHING, related_name="+", **k)


class Curso(Item):
    sigla = models.CharField(max_length=8, unique=True)
    nome = models.CharField(max_length=120)
    periodos = models.PositiveSmallIntegerField()

    class Meta(Item.Meta):
        constraints = [CheckConstraint(condition=Q(periodos__range=(1, 20)), name="curso_periodos")]


class Disciplina(Item):
    curso = _fk(Curso)
    periodo = models.PositiveSmallIntegerField()
    nome = models.CharField(max_length=160)
    ch = models.PositiveSmallIntegerField()
    modalidade = models.CharField(max_length=3)
    matriz = models.CharField(max_length=20, blank=True, default="")  # vazio: a atual

    class Meta(Item.Meta):
        constraints = [
            CheckConstraint(condition=Q(periodo__range=(1, 20), ch__range=(1, 1000)), name="disciplina_valores"),
            CheckConstraint(condition=Q(modalidade__in=MODALIDADES), name="disciplina_modalidade"),
        ]


class Professor(Item):
    nome = models.CharField(max_length=140)
    limite = models.FloatField(null=True)
    disponibilidade = models.JSONField(default=list)
    max_dias = models.PositiveSmallIntegerField(null=True)
    um_turno = models.BooleanField(default=False)
    disciplinas = models.JSONField(default=list)

    class Meta(Item.Meta):
        constraints = [CheckConstraint(condition=Q(limite__isnull=True) | Q(limite__range=(1, 60)), name="professor_limite"), CheckConstraint(condition=Q(max_dias__isnull=True) | Q(max_dias__range=(1, 6)), name="professor_max_dias")]


class Sala(Item):
    nome = models.CharField(max_length=60)


class Turma(Item):
    curso = _fk(Curso)
    periodo = models.PositiveSmallIntegerField()
    turno = models.CharField(max_length=1)
    numero = models.PositiveSmallIntegerField()
    matriz = models.CharField(max_length=20, blank=True, default="")
    sala = _fk(Sala, null=True)

    class Meta(Item.Meta):
        constraints = [
            UniqueConstraint(fields=["curso", "periodo", "turno", "numero"], name="turma_unica"),
            CheckConstraint(condition=Q(turno__in=("M", "N"), periodo__range=(1, 20), numero__range=(1, 99)), name="turma_valores"),
        ]


class Aula(Item):
    turma = _fk(Turma)
    disciplina = _fk(Disciplina)
    professor = _fk(Professor, null=True)
    dia = models.PositiveSmallIntegerField(null=True)
    junto_de = _fk("self", null=True)
    sala = _fk(Sala, null=True)

    class Meta(Item.Meta):
        constraints = [
            UniqueConstraint(fields=["turma", "disciplina"], name="aula_unica"),
            CheckConstraint(condition=Q(dia__isnull=True) | Q(dia__range=(1, 6)), name="aula_dia"),
            CheckConstraint(condition=Q(junto_de__isnull=True) | Q(professor__isnull=True, dia__isnull=True), name="aula_junta_segue_principal"),
        ]


class Versao(Item):
    """Cópia da distribuição. Sem chaves estrangeiras: o que deixou de existir é ignorado ao usar."""

    nome = models.CharField(max_length=60)
    quando = models.CharField(max_length=40)
    itens = models.JSONField(default=list)


class Registro(models.Model):
    """Histórico: só se acrescenta. `antes` guarda os valores anteriores do que mudou ou saiu."""

    quando = models.DateTimeField(auto_now_add=True, db_index=True)
    usuario = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, on_delete=models.SET_NULL, related_name="+")
    revisao = models.PositiveBigIntegerField()
    descricao = models.CharField(max_length=300)
    antes = models.JSONField(default=dict)
    depois = models.JSONField(default=dict)

    class Meta:
        ordering = ["-id"]
