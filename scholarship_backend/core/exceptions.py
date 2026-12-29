from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import exception_handler
import traceback

def custom_exception_handler(exc, context):
    response = exception_handler(exc, context)
    if response is None:
        traceback.print_exc()  # <-- prints the real error in your runserver terminal
        ...
        
def custom_exception_handler(exc, context):
    """Standardizes all DRF error responses into a predictable JSON envelope."""
    response = exception_handler(exc, context)
    if response is None:
        return Response(
            {
                "error": {
                    "code": "INTERNAL_SERVER_ERROR",
                    "message": "An unexpected error occurred.",
                    "details": {},
                }
            },
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

    detail = response.data
    message = "Request validation failed."
    if isinstance(detail, dict) and "detail" in detail:
        message = str(detail["detail"])
    elif isinstance(detail, list) and detail:
        message = str(detail[0])

    response.data = {
        "error": {
            "code": getattr(exc, "default_code", "API_ERROR").upper(),
            "message": message,
            "details": detail,
        }
    }
    return response
