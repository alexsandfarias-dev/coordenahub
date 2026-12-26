from django.urls import path

from . import views

urlpatterns = [
    path("", views.inicio, name="inicio"),
    path("api/dados", views.dados),
    path("api/mudancas", views.mudancas),
    path("api/historico", views.historico),
]
