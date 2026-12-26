from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import Usuario


@admin.register(Usuario)
class UsuarioAdmin(UserAdmin):
    list_display = ("username", "first_name", "last_name", "papel", "is_active")
    fieldsets = UserAdmin.fieldsets + (("CoordenaHub", {"fields": ("papel", "trocar_senha")}),)
    add_fieldsets = UserAdmin.add_fieldsets + ((None, {"fields": ("first_name", "last_name", "papel", "trocar_senha")}),)
