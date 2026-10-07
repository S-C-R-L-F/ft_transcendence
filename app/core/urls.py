from django.urls import path

from core.views import UserRegisterView

# toutes les routes qui commencent par api/ seont traitées par ici

urlpatterns = [
    path("register/", UserRegisterView.as_view(), name="register"),
]