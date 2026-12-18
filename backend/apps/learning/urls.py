from django.urls import path, re_path

from . import progress, submissions, views

urlpatterns = [
    path("csrf/", submissions.csrf_token, name="csrf-token"),
    path("guest-session/", progress.guest_session, name="guest-session"),
    path("progress/", progress.get_progress, name="progress"),
    path("challenges/<str:mission_id>/attempts/", progress.submit_attempt, name="mission-attempt"),
    path("tracks/", views.TrackList.as_view(), name="track-list"),
    path("tracks/<str:slug>/", views.TrackDetail.as_view(), name="track-detail"),
    path("lessons/", views.LessonList.as_view(), name="lesson-list"),
    path("lessons/<str:slug>/", views.LessonDetail.as_view(), name="lesson-detail"),
    path("challenges/<str:mission_id>/", views.MissionDetail.as_view(), name="mission-detail"),
    path("challenges/<str:mission_id>/check/", submissions.check_mission, name="mission-check"),
    re_path(r"^", views.unknown_api),
]
