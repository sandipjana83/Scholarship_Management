from django.db.models import Count
from apps.applications.models import Application
from apps.fellowships.models import FellowshipRecord
from apps.verification.models import Deficiency


def get_dashboard_analytics() -> dict:
    by_status = list(
        Application.objects.values("status").annotate(count=Count("id")).order_by("-count")
    )
    by_scheme = list(
        Application.objects.values("scheme__code", "scheme__name").annotate(count=Count("id"))
    )
    by_state = list(
        Application.objects.values("student__domicile_state")
        .annotate(count=Count("id"))
        .order_by("-count")[:15]
    )
    return {
        "total_applications": Application.objects.count(),
        "open_deficiencies": Deficiency.objects.filter(status=Deficiency.Status.OPEN).count(),
        "active_fellowships": FellowshipRecord.objects.filter(status=FellowshipRecord.Status.ACTIVE).count(),
        "applications_by_status": by_status,
        "applications_by_scheme": by_scheme,
        "applications_by_state": by_state,
    }
