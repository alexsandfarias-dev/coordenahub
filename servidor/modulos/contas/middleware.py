from django.shortcuts import redirect
from django.urls import reverse


class TrocaDeSenhaObrigatoria:
    """Quem recebeu senha provisória só navega depois de criar a própria."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        u = request.user
        if u.is_authenticated and u.trocar_senha and request.path not in (reverse("trocar_senha"), reverse("sair")):
            return redirect("trocar_senha")
        return self.get_response(request)
