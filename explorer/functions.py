def exponential(k):
    return lambda x, y: k * y

def logistic(r, K):
    return lambda x, y: r * y * (1 - y / K)