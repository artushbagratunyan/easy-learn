from django.urls import path, re_path

from . import submissions, views

urlpatterns = [
    path("csrf/", submissions.csrf_token, name="csrf-token"),
    path("tracks/", views.TrackList.as_view(), name="track-list"),
    path("tracks/<str:slug>/", views.TrackDetail.as_view(), name="track-detail"),
    path("lessons/", views.LessonList.as_view(), name="lesson-list"),
    path("lessons/<str:slug>/", views.LessonDetail.as_view(), name="lesson-detail"),
    path("challenges/<str:mission_id>/", views.MissionDetail.as_view(), name="mission-detail"),
    path("challenges/<str:mission_id>/check/", submissions.check_mission, name="mission-check"),
    re_path(r"^", views.unknown_api),
]
