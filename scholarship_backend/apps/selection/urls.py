from django.urls import path
from .views import SelectionListCreateView

urlpatterns = [
    path("", SelectionListCreateView.as_view(), name="selection-list-create"),
]
