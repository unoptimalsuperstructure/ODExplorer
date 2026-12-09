EULER_METHOD = 1
HEUN_METHOD = 2
RK4_METHOD = 3

EXPONENTIAL_GROWTH = 1
LOGISTIC_GROWTH = 2
NEWTONS_LAW_OF_COOLING = 3
QUADRATIC_GROWTH = 4
GOMPERTZ_GROWTH = 5
RECIPROCAL = 6

METHOD_CHOICES = [
    (EULER_METHOD, "Euler's method"),
    (HEUN_METHOD, "Heun's method"),
    (RK4_METHOD, "Runge-Kutta 4"),
]

ODE_CHOICES = [
    (EXPONENTIAL_GROWTH, "Exponential growth or decay"),
    (LOGISTIC_GROWTH, "Logistic growth"),
    (NEWTONS_LAW_OF_COOLING, "Newton's law of cooling"),
]