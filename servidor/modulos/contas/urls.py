from django.contrib.auth.views import LogoutView
from django.urls import path

from .views import Entrar, TrocarSenha

urlpatterns = [
    path("entrar/", Entrar.as_view(), name="entrar"),
    path("sair/", LogoutView.as_view(), name="sair"),
    path("senha/", TrocarSenha.as_view(), name="trocar_senha"),
]
