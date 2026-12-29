from django.urls import path
from .views import MarkNotificationReadView, MyNotificationListView

urlpatterns = [
    path("", MyNotificationListView.as_view(), name="notification-list"),
    path("<uuid:pk>/read/", MarkNotificationReadView.as_view(), name="notification-mark-read"),
]
