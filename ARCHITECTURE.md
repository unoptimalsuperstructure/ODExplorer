# ODExplorer Architecture

## 1. Overview

ODExplorer is an interactive educational application for exploring ordinary differential equations (ODEs) through numerical methods.

Its architecture separates the user interface, web API and numerical computation into distinct components:

- **React** provides the interactive frontend.
- **Django** handles HTTP requests, API endpoints and backend application logic.
- **Python** provides the numerical-computing environment in which ODEs and numerical methods are implemented.
- **Plotly** provides interactive visualisation of numerical solutions.
- **KaTeX** renders mathematical notation.

This separation allows the frontend and numerical engine to evolve independently while communicating through a well-defined API.

## 2. Technology Choices

### 2.1 Frontend: React and Vite

React is used to build the interactive user interface, while Vite provides the frontend development environment and build tooling.

The frontend is responsible for:

- Collecting user inputs and displaying available ODEs and numerical methods.
- Managing interactive application state.
- Sending calculation requests to the backend.
- Displaying numerical results and interactive graphs.
- Rendering mathematical expressions.

Plotly is used for graphing, allowing users to explore numerical solutions interactively.

Vite provides a lightweight development workflow without requiring a full-stack JavaScript framework.

### 2.2 Backend: Django and Python

Although React applications are commonly paired with Next.js, ODExplorer uses Django as its backend.

This is a deliberate decision based on the project's computational requirements.

ODExplorer is fundamentally a scientific-computing application. Its numerical engine is expected to grow beyond the initial implementation, potentially incorporating more sophisticated numerical methods, larger systems of differential equations and additional mathematical functionality.

Python provides access to a mature scientific-computing ecosystem, including libraries such as:

- **NumPy:** Numerical arrays, vectorised operations and matrix computations.
- **SciPy:** Numerical integration, optimisation, root finding and other scientific algorithms.
- **SymPy:** Symbolic mathematics, including differentiation and expression manipulation.

These libraries provide useful foundations for future extensions without requiring the project to implement every mathematical operation from scratch.

Django provides the HTTP interface between the React frontend and the Python numerical engine. It handles API requests, input validation and communication of calculation results.

#### Why not Next.js?

Next.js is a popular choice for React applications because it provides routing, server-side rendering and backend functionality within a unified JavaScript framework.

However, using Next.js would not eliminate the need for a separate computational backend. ODExplorer's numerical engine is intentionally implemented in Python to take advantage of its scientific-computing ecosystem.

Using Next.js alongside Python would therefore introduce another application layer without removing the need for the Python backend.

Django provides the backend functionality ODExplorer needs while keeping the numerical engine within the Python environment.

The choice is not a rejection of Next.js, but a decision to prioritise the project's computational requirements over adopting a unified JavaScript stack.

## 3. Separation of Responsibilities

The application is divided into three main layers.

### 3.1 Frontend

The React frontend handles user interaction and presentation.

It does not implement the numerical methods itself. Instead, it sends calculation requests to the backend and displays the returned results.

### 3.2 Backend API

The Django API acts as the communication layer between the frontend and numerical engine.

Its responsibilities include:

- Receiving calculation requests.
- Validating inputs.
- Selecting the requested ODE and numerical method.
- Invoking the numerical solver.
- Returning results in a format suitable for the frontend.

### 3.3 Numerical Engine

The numerical engine contains the mathematical implementation of ODExplorer.

ODE definitions and numerical methods are kept independent of Django and the HTTP request-response cycle.

This separation is particularly important for future development. Numerical methods should be reusable without requiring a Django request, and changes to the frontend should not require modifications to the underlying mathematical implementations.

## 4. Future Extensibility

The initial implementation focuses on first-order ODEs and numerical methods such as:

- Euler's method
- Heun's method (Improved Euler)
- Fourth-order Runge-Kutta (RK4)

However, the architecture is intended to accommodate further mathematical functionality.

One possible extension is support for higher-order ODEs and systems of first-order ODEs.

Higher-order ODEs can be reformulated as systems of first-order equations. Numerical methods such as Euler, Heun and RK4 can then operate on vector-valued states rather than individual scalar values.

This provides a natural direction for extending the existing numerical engine without requiring an entirely separate implementation of each numerical method.

Additional possibilities include symbolic differentiation, more advanced numerical solvers and further scientific-computing functionality through Python libraries.

These are potential extensions rather than requirements of the current implementation.

## 5. Architectural Principle

The main architectural principle behind ODExplorer is the separation of mathematical computation from web application concerns.

The numerical engine should remain independent of the frontend framework and Django. This makes it possible to extend the mathematical functionality, replace components of the user interface or expose the computational engine through other interfaces without rewriting its underlying numerical methods.

The technology choices are therefore guided primarily by the needs of the computational core, rather than by the popularity of any particular web development stack.
