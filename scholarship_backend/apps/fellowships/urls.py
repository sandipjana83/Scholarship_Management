from django.urls import path
from .views import FellowshipDisbursementView, FellowshipListCreateView

urlpatterns = [
    path("", FellowshipListCreateView.as_view(), name="fellowship-list-create"),
    path("<uuid:pk>/disbursements/", FellowshipDisbursementView.as_view(), name="fellowship-add-disbursement"),
]