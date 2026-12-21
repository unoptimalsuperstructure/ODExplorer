"""
URL configuration for myproject project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/5.0/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.contrib import admin
from django.urls import path, include
from django.views.generic import RedirectView
from . import views

urlpatterns = [
    path('admin/', admin.site.urls),
    path('', RedirectView.as_view(
        url='https://od-explorer-red.vercel.app/',
        permanent=False
    )),
    path('home/', views.homepage),
    path('about/', views.about),
    path('posts/', include('posts.urls')),
    path('explorer/', RedirectView.as_view(
        url='https://od-explorer-red.vercel.app/explorer/',
        permanent=False
    )),
    path('explorer/', include('explorer.urls')),
]
