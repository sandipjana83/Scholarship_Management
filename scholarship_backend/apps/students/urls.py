from django.urls import path
from .views import MyStudentProfileView, StudentProfileListView

urlpatterns = [
    path("me/profile/", MyStudentProfileView.as_view(), name="student-my-profile"),
    path("", StudentProfileListView.as_view(), name="student-list"),
]
