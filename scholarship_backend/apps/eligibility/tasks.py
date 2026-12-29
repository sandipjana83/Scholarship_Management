from celery import shared_task
from apps.applications.models import Application
from .services import evaluate_application_eligibility


@shared_task
def run_eligibility_assessment_task(application_id):
    application = Application.objects.select_related("student__user", "scheme").get(
        pk=application_id
    )
    assessment = evaluate_application_eligibility(application)
    return {
        "assessment_id": str(assessment.id),
        "assessment_status": assessment.assessment_status,
        "overall_result": assessment.overall_result,
    }