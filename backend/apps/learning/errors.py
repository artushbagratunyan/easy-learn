import logging

from django.http import JsonResponse
from django.utils.cache import add_never_cache_headers

logger = logging.getLogger("django.request")

ERRORS = {
    400: ("invalid_input", "Некорректные данные."),
    401: ("not_authenticated", "Требуется аутентификация."),
    403: ("forbidden", "Доступ запрещён."),
    404: ("not_found", "Ресурс не найден."),
    405: ("method_not_allowed", "Метод не поддерживается."),
    406: ("not_acceptable", "Доступен только формат JSON."),
    409: ("content_version_conflict", "Задание обновилось. Обновите страницу перед проверкой."),
    413: ("request_too_large", "Запрос слишком большой."),
    415: ("unsupported_media_type", "Формат запроса не поддерживается."),
    429: ("rate_limited", "Слишком много запросов."),
    500: ("internal_error", "Внутренняя ошибка сервера."),
    503: ("progress_unavailable", "Сохранение прогресса временно недоступно."),
}


def error_payload(status):
    code, message = ERRORS[status]
    return {"error": {"code": code, "message": message}}


def is_catalog_api(request):
    return request.path_info.startswith("/api/") and request.path_info != "/api/health/"


class CatalogErrorMiddleware:
    """Keep Django-generated errors on catalog URLs out of debug HTML."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)
        if (
            is_catalog_api(request)
            and response.status_code >= 400
            and response.headers.get("Content-Type", "").split(";")[0] != "application/json"
        ):
            status = response.status_code if response.status_code in ERRORS else 500
            json_error = JsonResponse(error_payload(status), status=status)
            response.status_code = status
            response.content = json_error.content
            response.headers["Content-Type"] = "application/json"
            response.headers["Content-Length"] = str(len(response.content))
        if request.path_info in ("/api/guest-session/", "/api/progress/") or (
                request.path_info.startswith("/api/challenges/") and request.path_info.endswith("/attempts/")):
            add_never_cache_headers(response)
        return response

    def process_exception(self, request, exception):
        if is_catalog_api(request):
            # Do not include exception text: it may contain private catalog data.
            logger.error("Unhandled catalog API exception: %s", type(exception).__name__)
            return JsonResponse(error_payload(500), status=500)
