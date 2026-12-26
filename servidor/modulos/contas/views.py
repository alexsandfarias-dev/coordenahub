from datetime import timedelta

from django.contrib.auth.views import LoginView, PasswordChangeView
from django.urls import reverse_lazy
from django.utils import timezone

from .models import TentativaDeAcesso

LIMITE, JANELA = 8, timedelta(minutes=15)


class Entrar(LoginView):
    template_name = "entrar.html"
    redirect_authenticated_user = True

    def _chave(self):
        return self.request.POST.get("username", "").strip().lower()[:150]

    def post(self, request, *args, **kwargs):
        recentes = TentativaDeAcesso.objects.filter(usuario=self._chave(), quando__gt=timezone.now() - JANELA)
        if recentes.count() >= LIMITE:
            return self.render_to_response(self.get_context_data(form=self.form_class(request), bloqueado=True), status=429)
        return super().post(request, *args, **kwargs)

    def form_invalid(self, form):
        TentativaDeAcesso.objects.filter(quando__lt=timezone.now() - JANELA).delete()
        TentativaDeAcesso.objects.create(usuario=self._chave())
        return super().form_invalid(form)

    def form_valid(self, form):
        TentativaDeAcesso.objects.filter(usuario=self._chave()).delete()
        return super().form_valid(form)


class TrocarSenha(PasswordChangeView):
    template_name = "senha.html"
    success_url = reverse_lazy("inicio")

    def form_valid(self, form):
        form.user.trocar_senha = False
        return super().form_valid(form)
