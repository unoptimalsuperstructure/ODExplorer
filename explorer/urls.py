from django.urls import path
from . import views

app_name = 'explorer'

urlpatterns = [
    path('', views.calc, name="calc"),
    path('result', views.calc_result, name="calc_result"),
    path('api/calculate/', views.api_calculate, name="api_calculate"),
    path('api/csrf/', views.csrf_token, name="csrf_token")
]