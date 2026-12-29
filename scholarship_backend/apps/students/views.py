from rest_framework import generics, status
from rest_framework.response import Response

from core.permissions import IsOfficial, IsStudent
from .models import StudentProfile
from .serializers import StudentProfileSerializer


class MyStudentProfileView(generics.RetrieveUpdateAPIView):
    """Allows a logged-in student to create, view, or update their own profile."""

    permission_classes = [IsStudent]
    serializer_class = StudentProfileSerializer

    def get_object(self):
        profile, _ = StudentProfile.objects.get_or_create(user=self.request.user)
        return profile

    def post(self, request, *args, **kwargs):
        profile, created = StudentProfile.objects.get_or_create(user=request.user)
        serializer = self.get_serializer(profile, data=request.data, partial=not created)
        serializer.is_valid(raise_exception=True)
        serializer.save(user=request.user)
        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class StudentProfileListView(generics.ListAPIView):
    """Officials can search and filter student profiles."""

    permission_classes = [IsOfficial]
    queryset = StudentProfile.objects.select_related("user").all()
    serializer_class = StudentProfileSerializer
    filterset_fields = ("domicile_state", "category")
    search_fields = ("user__full_name", "user__email", "tribe_name", "university_name")