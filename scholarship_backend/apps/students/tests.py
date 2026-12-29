from datetime import date
from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

User = get_user_model()


class StudentProfileTests(APITestCase):
    def test_student_can_create_and_fetch_own_profile(self):
        student = User.objects.create_user(
            email="profile@example.com", full_name="Birsa Oraon", password="StrongPassword@123"
        )
        self.client.force_authenticate(user=student)
        resp = self.client.post(
            reverse("student-my-profile"),
            {
                "date_of_birth": str(date(2000, 5, 15)),
                "gender": "Male",
                "category": "ST",
                "tribe_name": "Oraon",
                "domicile_state": "Jharkhand",
                "district": "Ranchi",
                "address": "12 Main Road, Ranchi",
                "annual_family_income_inr": "350000.00",
                "highest_qualification": "M.Sc",
                "qualifying_percentage": "72.50",
                "university_name": "Ranchi University",
            },
        )
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        get_resp = self.client.get(reverse("student-my-profile"))
        self.assertEqual(get_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(get_resp.data["tribe_name"], "Oraon")
