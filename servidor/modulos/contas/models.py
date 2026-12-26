from django.contrib.auth.models import AbstractUser
from django.db import models


class Usuario(AbstractUser):
    class Papel(models.TextChoices):
        ADMIN = "ADMIN", "Administrador"
        COORDENADOR = "COORD", "Coordenador"
        LEITURA = "LEITURA", "Somente leitura"

    papel = models.CharField(max_length=8, choices=Papel, default=Papel.LEITURA)
    trocar_senha = models.BooleanField("trocar a senha no próximo acesso", default=False)

    @property
    def administra(self):
        return self.is_superuser or self.papel == self.Papel.ADMIN

    @property
    def edita(self):
        return self.administra or self.papel == self.Papel.COORDENADOR

    def __str__(self):
        return self.get_full_name() or self.username


class TentativaDeAcesso(models.Model):
    """Senhas erradas recentes, para frear adivinhação."""

    usuario = models.CharField(max_length=150, db_index=True)
    quando = models.DateTimeField(auto_now_add=True)
