from math import log

def exponential(k):
    return lambda x, y: k * y

def logistic(r, K):
    return lambda x, y: r * y * (1 - y / K)

def newton(k, T_a):
    return lambda x, y: -k * (y - T_a)

def quadratic():
    return lambda x, y: y ** 2

def gompertz(r, K):
    return lambda x, y: r * y * log(K / y)

def reciprocal():
    return lambda x, y: 1 / x