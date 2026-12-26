from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path("admin/", admin.site.urls),
    path("", include("modulos.contas.urls")),
    path("", include("modulos.distribuicao.urls")),
]
