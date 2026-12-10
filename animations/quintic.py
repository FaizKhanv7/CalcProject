"""Render from the repository root with Manim Community:
python -m manim --resolution 3840,2160 --fps 60 animations/quintic.py Derivatives IntegratingTwice
"""

import numpy as np
from manim import Axes, Create, Scene, Transform, VGroup, VMobject

X_MIN, X_MAX = -1.5, 1.5
Y_MIN, Y_MAX = -18, 20
BLUE, RED, GREEN, WHITE = "#6aa6ff", "#ff7a70", "#5fd39a", "#f1f1f3"


def original(x):
    return 3 * x**5 - 4 * x**3 + 2 * x**2 - 7 * x + 5


def first_derivative(x):
    return 15 * x**4 - 12 * x**2 + 4 * x - 7


def second_derivative(x):
    return 60 * x**3 - 24 * x + 4


def graph_axes():
    return Axes(
        x_range=[X_MIN, X_MAX, 0.5],
        y_range=[Y_MIN, Y_MAX, 5],
        x_length=12,
        y_length=6.4,
        tips=False,
        axis_config={
            "color": "#73737c",
            "stroke_width": 1.5,
            "tick_size": 0.045,
        },
    )


def curve(axes, function, color, width=3.5):
    """Create paths only for segments visible inside the y window."""
    xs = np.linspace(X_MIN, X_MAX, 640)
    ys = function(xs)
    segments = []
    current = []
    for xa, xb, ya, yb in zip(xs[:-1], xs[1:], ys[:-1], ys[1:]):
        if max(ya, yb) < Y_MIN or min(ya, yb) > Y_MAX:
            if current:
                segments.append(current)
                current = []
            continue
        start, end = np.clip([ya, yb], Y_MIN, Y_MAX)
        if ya != yb:
            left = xa + (xb - xa) * (start - ya) / (yb - ya)
            right = xa + (xb - xa) * (end - ya) / (yb - ya)
        else:
            left, right = xa, xb
        if not current:
            current.append(axes.c2p(left, start))
        current.append(axes.c2p(right, end))
    if current:
        segments.append(current)
    return VGroup(
        *[
            VMobject(stroke_color=color, stroke_width=width).set_points_as_corners(points)
            for points in segments
        ]
    )


class Derivatives(Scene):
    def construct(self):
        self.camera.background_color = "#000000"
        axes = graph_axes()
        self.add(axes)
        for fn, color in [
            (original, BLUE),
            (first_derivative, RED),
            (second_derivative, GREEN),
        ]:
            self.play(Create(curve(axes, fn, color)), run_time=1.3)
            self.wait(0.35)
        self.wait(0.7)


class IntegratingTwice(Scene):
    def construct(self):
        self.camera.background_color = "#000000"
        axes = graph_axes()
        self.add(axes, curve(axes, original, BLUE, width=6))
        self.play(Create(curve(axes, second_derivative, GREEN)), run_time=1.1)
        antiderivative = curve(axes, lambda x: first_derivative(x) + 7, RED)
        self.play(Create(antiderivative), run_time=1.1)
        reconstruction = curve(axes, lambda x: original(x) + 7 * x - 5, WHITE)
        self.play(Create(reconstruction), run_time=1.1)
        self.wait(0.5)
        self.play(
            Transform(antiderivative, curve(axes, first_derivative, RED)),
            Transform(reconstruction, curve(axes, original, WHITE)),
            run_time=1.8,
        )
        self.wait(0.8)
