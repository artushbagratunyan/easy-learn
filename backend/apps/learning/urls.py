from django.urls import path, re_path

from . import views

urlpatterns = [
    path("tracks/", views.TrackList.as_view(), name="track-list"),
    path("tracks/<str:slug>/", views.TrackDetail.as_view(), name="track-detail"),
    path("lessons/", views.LessonList.as_view(), name="lesson-list"),
    path("lessons/<str:slug>/", views.LessonDetail.as_view(), name="lesson-detail"),
    path("challenges/<str:mission_id>/", views.MissionDetail.as_view(), name="mission-detail"),
    re_path(r"^", views.unknown_api),
]
