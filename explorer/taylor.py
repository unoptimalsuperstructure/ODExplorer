import math
from numbers import Real

class TaylorError(Exception):
    """Base exception for Taylor approximation errors."""


class TaylorInputError(TaylorError):
    """Invalid inputs for Taylor approximation."""


class TaylorSingularityError(TaylorError):
    """The ODE is singular at the expansion centre."""


class TaylorComputationError(TaylorError):
    """Taylor coefficient computation failed."""

class TaylorSeries:
    """A truncated Taylor series with coefficients in ascending order."""

    def __init__(self, coefficients):
        if not coefficients:
            raise ValueError("At least one coefficient is required.")

        self.coefficients = list(coefficients)
        self.degree = len(self.coefficients) - 1

    @classmethod
    def constant(cls, value, degree):
        return cls([value] + [0.0] * degree)

    @classmethod
    def variable(cls, value, degree):
        if degree < 1:
            raise ValueError("Degree must be at least 1.")

        return cls([value, 1.0] + [0.0] * (degree - 1))

    def _coerce(self, other):
        if isinstance(other, TaylorSeries):
            if other.degree != self.degree:
                raise ValueError("Taylor series degrees must match.")
            return other

        return TaylorSeries.constant(other, self.degree)

    def __add__(self, other):
        other = self._coerce(other)

        return TaylorSeries([
            a + b
            for a, b in zip(self.coefficients, other.coefficients)
        ])

    __radd__ = __add__

    def __neg__(self):
        return TaylorSeries([-a for a in self.coefficients])

    def __sub__(self, other):
        return self + (-self._coerce(other))

    def __rsub__(self, other):
        return self._coerce(other) - self

    def __mul__(self, other):
        other = self._coerce(other)
        n = self.degree

        result = [0.0] * (n + 1)

        for k in range(n + 1):
            result[k] = sum(
                self.coefficients[j] * other.coefficients[k - j]
                for j in range(k + 1)
            )

        return TaylorSeries(result)

    __rmul__ = __mul__

    def reciprocal(self):
        a = self.coefficients
        if a[0] == 0:
            raise ValueError("Cannot divide by a series with zero constant term.")

        result = [0.0] * (self.degree + 1)
        result[0] = 1 / a[0]

        for n in range(1, self.degree + 1):
            result[n] = -sum(
                a[k] * result[n - k]
                for k in range(1, n + 1)
            ) / a[0]

        return TaylorSeries(result)

    def __truediv__(self, other):
        other = self._coerce(other)
        return self * other.reciprocal()

    def __rtruediv__(self, other):
        return self._coerce(other) / self

    def __pow__(self, power):
        if isinstance(power, bool) or not isinstance(power, int):
            raise TypeError("Only integer powers are supported.")

        if power == 0:
            return TaylorSeries.constant(1.0, self.degree)

        if power < 0:
            return (self.reciprocal()) ** (-power)

        result = TaylorSeries.constant(1.0, self.degree)
        base = self
        exponent = power

        while exponent:
            if exponent % 2:
                result = result * base
            base = base * base
            exponent //= 2

        return result

    def exp(self):
        a = self.coefficients
        result = [0.0] * (self.degree + 1)

        result[0] = math.exp(a[0])

        for n in range(1, self.degree + 1):
            result[n] = sum(
                k * a[k] * result[n - k]
                for k in range(1, n + 1)
            ) / n

        return TaylorSeries(result)

    def log(self):
        a = self.coefficients

        if a[0] <= 0:
            raise ValueError("Logarithm requires a positive constant term.")

        result = [0.0] * (self.degree + 1)
        result[0] = math.log(a[0])

        for n in range(1, self.degree + 1):
            result[n] = (
                n * a[n]
                - sum(
                    k * result[k] * a[n - k]
                    for k in range(1, n)
                )
            ) / (n * a[0])

        return TaylorSeries(result)

    def sin(self):
        a = self.coefficients
        sine = [0.0] * (self.degree + 1)
        cosine = [0.0] * (self.degree + 1)

        sine[0] = math.sin(a[0])
        cosine[0] = math.cos(a[0])

        for n in range(1, self.degree + 1):
            sine[n] = sum(
                k * a[k] * cosine[n - k]
                for k in range(1, n + 1)
            ) / n

            cosine[n] = -sum(
                k * a[k] * sine[n - k]
                for k in range(1, n + 1)
            ) / n

        return TaylorSeries(sine)

    def cos(self):
        a = self.coefficients
        sine = [0.0] * (self.degree + 1)
        cosine = [0.0] * (self.degree + 1)

        sine[0] = math.sin(a[0])
        cosine[0] = math.cos(a[0])

        for n in range(1, self.degree + 1):
            sine[n] = sum(
                k * a[k] * cosine[n - k]
                for k in range(1, n + 1)
            ) / n

            cosine[n] = -sum(
                k * a[k] * sine[n - k]
                for k in range(1, n + 1)
            ) / n

        return TaylorSeries(cosine)

    def evaluate(self, t):
        """Evaluate the polynomial at an offset t using Horner's method."""
        result = 0.0

        for coefficient in reversed(self.coefficients):
            result = result * t + coefficient

        return result

    def __repr__(self):
        return f"TaylorSeries({self.coefficients!r})"


def _validate_finite_series(series):
    try:
        if not all(
            math.isfinite(value)
            for value in series.coefficients
        ):
            raise TaylorComputationError(
                "Taylor coefficient computation produced non-finite values."
            )
    except (TypeError, ValueError, OverflowError) as error:
        raise TaylorComputationError(
            "Unable to validate Taylor coefficients."
        ) from error


def exp(value):
    if isinstance(value, TaylorSeries):
        return value.exp()
    return math.exp(value)


def log(value):
    if isinstance(value, TaylorSeries):
        return value.log()
    return math.log(value)


def sin(value):
    if isinstance(value, TaylorSeries):
        return value.sin()
    return math.sin(value)


def cos(value):
    if isinstance(value, TaylorSeries):
        return value.cos()
    return math.cos(value)



def _validate_taylor_inputs(x0, y0, degree):
    if isinstance(degree, bool) or not isinstance(degree, int):
        raise TaylorInputError("Degree must be an integer.")

    if not 1 <= degree <= 10:
        raise TaylorInputError("Degree must be between 1 and 10.")

    if isinstance(x0, bool) or not isinstance(x0, Real):
        raise TaylorInputError("Expansion centre must be a real number.")

    if not math.isfinite(x0):
        raise TaylorInputError("Expansion centre must be finite.")

    if isinstance(y0, (list, tuple)):
        if len(y0) != 2:
            raise TaylorInputError("Second-order initial conditions must contain position and velocity.")

        for value in y0:
            if isinstance(value, bool) or not isinstance(value, Real):
                raise TaylorInputError("Initial conditions must be real numbers.")

            if not math.isfinite(value):
                raise TaylorInputError("Initial conditions must be finite.")

        return 2

    if isinstance(y0, bool) or not isinstance(y0, Real):
        raise TaylorInputError("Initial condition must be a real number.")

    if not math.isfinite(y0):
        raise TaylorInputError("Initial condition must be finite.")

    return 1


def _as_taylor_series(value, degree):
    if isinstance(value, TaylorSeries):
        return value

    return TaylorSeries.constant(value, degree)


def taylor_polynomial(ode, x0, y0, degree):
    """
    Generate the Taylor polynomial of an ODE solution about x0.

    For first-order ODEs, y0 is the solution value at x0.

    For second-order ODEs, y0 must contain (position, velocity)
    at x0.

    Returns the coefficients in ascending order.
    """

    order = _validate_taylor_inputs(x0, y0, degree)

    ode.validate_taylor_center(x0)

    x = TaylorSeries.variable(x0, degree)

    if order == 1:
        y = TaylorSeries.constant(y0, degree)

        for k in range(degree):
            try:
                derivative = _as_taylor_series(
                    ode.derivative(x, y),
                    degree,
                )

                _validate_finite_series(derivative)

                y.coefficients[k + 1] = (
                    derivative.coefficients[k] / (k + 1)
                )

                _validate_finite_series(y)

            except TaylorError:
                raise
            except (ArithmeticError, ValueError, TypeError, IndexError) as error:
                raise TaylorComputationError(
                    "Unable to compute Taylor coefficients."
                ) from error

        return y.coefficients.copy()

    y = TaylorSeries.constant(y0[0], degree)
    velocity = TaylorSeries.constant(y0[1], degree)

    for k in range(degree):
        try:
            derivatives = ode.derivative(
                x,
                [y, velocity],
            )

            y_derivative = _as_taylor_series(
                derivatives[0],
                degree,
            )

            _validate_finite_series(y_derivative)

            velocity_derivative = _as_taylor_series(
                derivatives[1],
                degree,
            )

            _validate_finite_series(velocity_derivative)

            y.coefficients[k + 1] = (
                y_derivative.coefficients[k] / (k + 1)
            )

            _validate_finite_series(y)

            velocity.coefficients[k + 1] = (
                velocity_derivative.coefficients[k] / (k + 1)
            )

            _validate_finite_series(velocity)

        except TaylorError:
            raise
        except (ArithmeticError, ValueError, TypeError, IndexError) as error:
            raise TaylorComputationError(
                "Unable to compute Taylor coefficients."
            ) from error

    return y.coefficients.copy()