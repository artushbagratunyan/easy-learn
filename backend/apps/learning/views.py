import re

from django.http import JsonResponse
from django.shortcuts import get_object_or_404
from rest_framework.exceptions import MethodNotAllowed, NotFound, ValidationError
from rest_framework.response import Response
from rest_framework.throttling import SimpleRateThrottle
from rest_framework.views import APIView, exception_handler

from .errors import ERRORS, error_payload, logger
from .models import Lesson, Track
from .publication import public_missions
from .registry import PREREQUISITES, TRACK_SLUGS
from .serializers import (
    LessonDetailSerializer, LessonSummarySerializer, MissionDetailSerializer,
    TrackDetailSerializer, TrackSerializer,
)


def unknown_api(request):
    return JsonResponse(error_payload(404), status=404)


class CatalogThrottle(SimpleRateThrottle):
    scope = "learning_catalog"
    rate = "120/min"

    def get_cache_key(self, request, view):
        return self.cache_format % {"scope": self.scope, "ident": request.META.get("REMOTE_ADDR", "")}


class CatalogView(APIView):
    http_method_names = ["get", "head"]
    throttle_classes = [CatalogThrottle]
    query_fields = ()

    def initial(self, request, *args, **kwargs):
        if request.method not in ("GET", "HEAD"):
            raise MethodNotAllowed(request.method)
        if len(request.META.get("QUERY_STRING", "")) > 512:
            raise ValidationError()
        if request.query_params.keys() - set(self.query_fields):
            raise ValidationError()
        super().initial(request, *args, **kwargs)

    def handle_exception(self, exc):
        response = exception_handler(exc, self.get_exception_handler_context())
        if response is None:
            logger.error("Unhandled catalog API exception: %s", type(exc).__name__)
            response = Response(status=500)
        status = response.status_code
        if status not in ERRORS:
            status = response.status_code = 500
        response.data = error_payload(status)
        response.exception = True
        return response


class TrackList(CatalogView):
    def get(self, request):
        tracks = Track.objects.filter(is_published=True)
        return Response({"results": TrackSerializer(tracks, many=True).data})


class TrackDetail(CatalogView):
    def get(self, request, slug):
        if slug not in TRACK_SLUGS:
            raise NotFound()
        track = get_object_or_404(Track, slug=slug, is_published=True)
        track.published_lessons = track.lessons.filter(is_published=True)
        track.published_missions = [
            mission for mission in public_missions()
            if mission.lesson_id and mission.lesson.track_id == track.pk
        ]
        return Response(TrackDetailSerializer(track).data)


class LessonList(CatalogView):
    query_fields = ("track",)

    def get(self, request):
        tracks = request.query_params.getlist("track")
        if len(tracks) != 1 or tracks[0] not in TRACK_SLUGS:
            return Response(
                {"error": {**error_payload(400)["error"], "fields": {"track": ["Укажите один из четырёх миров."]}}},
                status=400,
            )
        lessons = Lesson.objects.filter(is_published=True, track__slug=tracks[0], track__is_published=True)
        return Response({"results": LessonSummarySerializer(lessons, many=True).data})


class LessonDetail(CatalogView):
    def get(self, request, slug):
        if not re.fullmatch(r"[A-Za-z0-9_-]{1,64}", slug):
            raise NotFound()
        lesson = get_object_or_404(
            Lesson.objects.select_related("track"), slug=slug, is_published=True, track__is_published=True,
        )
        lesson.published_missions = [mission for mission in public_missions() if mission.lesson_id == lesson.pk]
        return Response(LessonDetailSerializer(lesson).data)


class MissionDetail(CatalogView):
    def get(self, request, mission_id):
        if mission_id in PREREQUISITES:
            for mission in public_missions():
                if mission.mission_id == mission_id:
                    return Response(MissionDetailSerializer(mission).data)
        raise NotFound()
