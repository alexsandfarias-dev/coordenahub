"""Cria uma pessoa, ou gera senha nova para quem já existe. A senha aparece uma única vez."""
import secrets

from django.core.management.base import BaseCommand

from modulos.contas.models import Usuario


class Command(BaseCommand):
    help = __doc__

    def add_arguments(self, parser):
        parser.add_argument("usuario")
        parser.add_argument("nome", nargs="?", default="")
        parser.add_argument("--papel", choices=[p.value for p in Usuario.Papel])

    def handle(self, *args, usuario, nome, papel, **opcoes):
        u, novo = Usuario.objects.get_or_create(username=usuario.lower(), defaults={"papel": papel or Usuario.Papel.COORDENADOR})
        if nome:
            u.first_name = nome
        if papel:
            u.papel = papel
        u.is_staff = u.is_superuser = u.papel == Usuario.Papel.ADMIN
        senha = secrets.token_urlsafe(9)
        u.set_password(senha)
        u.trocar_senha = True
        u.save()
        self.stdout.write(f"{'Criado' if novo else 'Senha nova'}: {u.username}  senha provisória: {senha}  ({u.get_papel_display()})")
