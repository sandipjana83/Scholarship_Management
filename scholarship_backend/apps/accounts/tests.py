from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

User = get_user_model()


class AuthenticationTests(APITestCase):
    def test_student_registration_and_login(self):
        reg_resp = self.client.post(
            reverse("auth-register"),
            {
                "email": "student@example.com",
                "full_name": "Asha Munda",
                "phone_number": "9876543210",
                "password": "StrongPassword@123",
                "confirm_password": "StrongPassword@123",
            },
        )
        self.assertEqual(reg_resp.status_code, status.HTTP_201_CREATED)

        login_resp = self.client.post(
            reverse("auth-login"),
            {"email": "student@example.com", "password": "StrongPassword@123"},
        )
        self.assertEqual(login_resp.status_code, status.HTTP_200_OK)
        self.assertIn("access", login_resp.data)
        self.assertIn("refresh", login_resp.data)

    def test_student_cannot_create_staff_users(self):
        student = User.objects.create_user(
            email="s1@example.com", full_name="Student One", password="StrongPassword@123"
        )
        self.client.force_authenticate(user=student)
        resp = self.client.get(reverse("staff-users"))
        self.assertEqual(resp.status_code, status.HTTP_403_FORBIDDEN)
