import json

from django.conf import settings
from django.contrib.auth.decorators import login_not_required
from django.core.exceptions import PermissionDenied, ValidationError
from django.http import HttpResponse, JsonResponse
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_GET, require_POST

from .models import Registro
from .services import Conflito, ler, quadro, tentar


@never_cache
@ensure_csrf_cookie
@require_GET
def inicio(request):
    arquivo = settings.WEB_DIR / "index.html"
    if not arquivo.exists():
        return HttpResponse("As telas ainda não foram montadas. Rode: npm run build:servidor", status=503, content_type="text/plain; charset=utf-8")
    return HttpResponse(arquivo.read_bytes())


def api(view):
    """As telas esperam 401 em JSON, e não um redirecionamento para o login."""

    @login_not_required
    @never_cache
    def interno(request):
        if not request.user.is_authenticated:
            return JsonResponse({"erro": "Entre de novo."}, status=401)
        return view(request)

    return interno


def _estado(request, status=200, **extra):
    revisao, dados = ler()
    u = request.user
    return JsonResponse({"revisao": revisao, "dados": dados, "usuario": {"nome": str(u), "login": u.username, "edita": u.edita, "administra": u.administra}, **extra}, status=status)


@api
@require_GET
def dados(request):
    desde = request.GET.get("desde", "")
    if desde.isdigit() and int(desde) == quadro().revisao:
        return HttpResponse(status=204)
    return _estado(request)


@api
@require_POST
def mudancas(request):
    try:
        p = json.loads(request.body)
        base, origem, descricao, m = p["base"], p["origem"], p["descricao"], p["mudancas"]
        if type(base) is not int or not (isinstance(origem, str) and 0 < len(origem) <= 40) or not isinstance(descricao, str):
            raise ValueError
    except (ValueError, KeyError, TypeError):
        return JsonResponse({"erro": "Pedido inválido."}, status=400)
    try:
        tentar(request.user, base=base, origem=origem, descricao=descricao.replace("\x00", "")[:300], mudancas=m)
    except Conflito:
        ultimo = Registro.objects.select_related("usuario").exclude(usuario=request.user).first()
        quem = str(ultimo.usuario) if ultimo and ultimo.usuario else "Outra pessoa"
        return _estado(request, 409, erro=f"{quem} mudou isso antes de você. A tela foi atualizada; confira e tente de novo.")
    except PermissionDenied as e:
        return JsonResponse({"erro": str(e)}, status=403)
    except ValidationError as e:
        return JsonResponse({"erro": " ".join(e.messages)}, status=400)
    return _estado(request)


@api
@require_GET
def historico(request):
    antes = request.GET.get("antes", "")
    qs = Registro.objects.select_related("usuario").defer("antes", "depois")
    if antes.isdigit():
        qs = qs.filter(id__lt=int(antes))
    itens = [{"id": r.id, "quando": r.quando.isoformat(), "quem": str(r.usuario) if r.usuario else "", "texto": r.descricao} for r in qs[:31]]
    return JsonResponse({"itens": itens[:30], "mais": len(itens) > 30})
