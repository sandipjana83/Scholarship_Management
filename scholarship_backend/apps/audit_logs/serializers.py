from rest_framework import serializers
from .models import AuditLog


class AuditLogSerializer(serializers.ModelSerializer):
    actor_email = serializers.EmailField(source="actor.email", read_only=True, allow_null=True)
    actor_name = serializers.SerializerMethodField()
    actor_role = serializers.SerializerMethodField()

    class Meta:
        model = AuditLog
        fields = (
            "id",
            "actor",
            "actor_name",
            "actor_email",
            "actor_role",
            "action",
            "entity_type",
            "entity_id",
            "details",
            "ip_address",
            "created_at",
        )

    def get_actor_name(self, obj):
        if not obj.actor:
            return "System"
        return getattr(obj.actor, "full_name", None) or obj.actor.email

    def get_actor_role(self, obj):
        if not obj.actor:
            return "SYSTEM"
        return getattr(obj.actor, "role", "USER")