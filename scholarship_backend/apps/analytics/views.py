from rest_framework.response import Response
from rest_framework.views import APIView

from core.permissions import IsSchemeAdmin
from .services import get_dashboard_analytics


class AdminAnalyticsOverviewView(APIView):
    permission_classes = [IsSchemeAdmin]

    def get(self, request):
        return Response(get_dashboard_analytics())
