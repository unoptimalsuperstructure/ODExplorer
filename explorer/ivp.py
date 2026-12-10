class IVP:
    def __init__(self, ode, x0, y0):
        self.ode = ode
        self.set_initial_conditions(x0, y0)

    def set_initial_conditions(self, x0, y0):
        self.x0 = x0
        self.y0 = y0