from rest_framework import serializers

from .models import Challenge, Lesson, Track
from .registry import FINAL_MISSION


class TrackSerializer(serializers.ModelSerializer):
    mission_count = serializers.SerializerMethodField()

    def get_mission_count(self, track):
        return 7

    class Meta:
        model = Track
        fields = ("slug", "name", "description", "order", "mission_count")


class LessonSummarySerializer(serializers.ModelSerializer):
    class Meta:
        model = Lesson
        fields = ("slug", "title", "objective", "order")


class MissionSummarySerializer(serializers.ModelSerializer):
    id = serializers.CharField(source="mission_id")
    prerequisites = serializers.SlugRelatedField(slug_field="mission_id", many=True, read_only=True)

    class Meta:
        model = Challenge
        fields = ("id", "title", "order", "difficulty", "prerequisites")


class TrackDetailSerializer(TrackSerializer):
    lessons = LessonSummarySerializer(source="published_lessons", many=True)
    missions = MissionSummarySerializer(source="published_missions", many=True)

    class Meta(TrackSerializer.Meta):
        fields = TrackSerializer.Meta.fields + ("lessons", "missions")


class LessonDetailSerializer(LessonSummarySerializer):
    track = serializers.CharField(source="track.slug")
    missions = MissionSummarySerializer(source="published_missions", many=True)

    class Meta(LessonSummarySerializer.Meta):
        fields = LessonSummarySerializer.Meta.fields + ("track", "content", "missions")


class MissionDetailSerializer(MissionSummarySerializer):
    track = serializers.CharField(source="lesson.track.slug", allow_null=True)
    lesson = serializers.CharField(source="lesson.slug", allow_null=True)
    related_tracks = serializers.SlugRelatedField(slug_field="slug", many=True, read_only=True)

    class Meta(MissionSummarySerializer.Meta):
        fields = MissionSummarySerializer.Meta.fields + (
            "track", "lesson", "objective", "description", "instructions", "explanation",
            "starter_code", "hints", "expected_behavior", "check_type", "public_criteria", "related_tracks", "content_version",
        )

    def get_fields(self):
        fields = super().get_fields()
        if self.instance.mission_id != FINAL_MISSION:
            fields.pop("related_tracks")
        return fields
