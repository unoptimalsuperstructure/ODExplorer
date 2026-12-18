from django.urls import path
from . import views

app_name = 'explorer'

urlpatterns = [
    path('api/calculate/', views.api_calculate, name="api_calculate"),
    path('api/taylor/', views.api_taylor, name="api_taylor"),
    path('api/csrf/', views.csrf_token, name="csrf_token")
]