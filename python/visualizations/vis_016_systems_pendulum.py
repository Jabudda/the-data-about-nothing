"""VIS-016 · Animated systems interactions
The Ripple Effect of a Bad Decision (Kra-America)

A double pendulum: the upper arm stands for a decision and the lower arm for
everything downstream of it. This is a conceptual illustration of a coupled
system. It is NOT a model of business operations and predicts nothing.
Equations of motion follow the Matplotlib gallery example
"The double pendulum problem"; the integration here uses a Runge-Kutta step.
"""
import matplotlib.pyplot as plt
import numpy as np
from matplotlib.animation import FuncAnimation, PillowWriter

from tdan import BLUE, CHARTS, CORAL, GOLD_LIGHT, INK, MUTED, apply_theme, dataset, finish

G = 9.8


def derivatives(state, l1, l2, m1, m2):
    th1, w1, th2, w2 = state
    delta = th2 - th1
    den1 = (m1 + m2) * l1 - m2 * l1 * np.cos(delta) ** 2
    den2 = (l2 / l1) * den1
    a1 = (m2 * l1 * w1 * w1 * np.sin(delta) * np.cos(delta)
          + m2 * G * np.sin(th2) * np.cos(delta)
          + m2 * l2 * w2 * w2 * np.sin(delta)
          - (m1 + m2) * G * np.sin(th1)) / den1
    a2 = (-m2 * l2 * w2 * w2 * np.sin(delta) * np.cos(delta)
          + (m1 + m2) * G * np.sin(th1) * np.cos(delta)
          - (m1 + m2) * l1 * w1 * w1 * np.sin(delta)
          - (m1 + m2) * G * np.sin(th2)) / den2
    return np.array([w1, a1, w2, a2])


def simulate(upper_deg, lower_deg, l1=1.0, l2=1.0, m1=1.0, m2=1.0, dt=0.01, duration=12.0):
    """Integrate the pendulum with fourth-order Runge-Kutta steps."""
    steps = int(duration / dt)
    states = np.empty((steps + 1, 4))
    states[0] = [np.radians(upper_deg), 0.0, np.radians(lower_deg), 0.0]
    args = (l1, l2, m1, m2)
    for i in range(steps):
        s = states[i]
        k1 = derivatives(s, *args)
        k2 = derivatives(s + dt / 2 * k1, *args)
        k3 = derivatives(s + dt / 2 * k2, *args)
        k4 = derivatives(s + dt * k3, *args)
        states[i + 1] = s + dt / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
    x1 = l1 * np.sin(states[:, 0])
    y1 = -l1 * np.cos(states[:, 0])
    x2 = x1 + l2 * np.sin(states[:, 2])
    y2 = y1 - l2 * np.cos(states[:, 2])
    return np.arange(steps + 1) * dt, x1, y1, x2, y2


def parameters():
    rows = {row[0]: row[1] for row in dataset("ripple")["table"]["rows"]}
    return dict(upper_deg=rows["Upper start angle (degrees)"], lower_deg=rows["Lower start angle (degrees)"],
                l1=rows["Upper arm length"], l2=rows["Lower arm length"],
                m1=rows["Upper mass"], m2=rows["Lower mass"],
                dt=0.01, duration=rows["Duration (seconds)"])


def render():
    apply_theme()
    p = parameters()
    t, x1, y1, x2, y2 = simulate(**p)
    nudged = dict(p, upper_deg=p["upper_deg"] + 1)        # the same decision, one degree bolder
    _, _, _, x2b, y2b = simulate(**nudged)

    fig, (left, right) = plt.subplots(1, 2, figsize=(11, 5), gridspec_kw={"width_ratios": [1, 1.25]})
    stop = 500                                             # the first five seconds
    left.plot(x2[:stop], y2[:stop], color=CORAL, linewidth=1, alpha=0.9, label="Downstream (lower arm)")
    left.plot(x1[:stop], y1[:stop], color=BLUE, linewidth=2, label="The decision (upper arm)")
    left.plot([0, x1[stop], x2[stop]], [0, y1[stop], y2[stop]], color=INK, linewidth=2.5,
              marker="o", markersize=8, markerfacecolor=GOLD_LIGHT, markeredgecolor="#1d2128")
    left.set(xlim=(-2.2, 2.2), ylim=(-2.2, 2.2), xticks=[], yticks=[])
    left.set_aspect("equal")
    left.grid(visible=False)
    for spine in left.spines.values():
        spine.set_visible(False)
    left.legend(loc="upper center", bbox_to_anchor=(0.5, 0.02), ncols=1)
    left.set_title("The first 5 seconds: one swings, the other flails", fontsize=11)

    right.plot(t, y2, color=CORAL, linewidth=1.6, label=f"Start angle {p['upper_deg']:.0f}°")
    right.plot(t, y2b, color=GOLD_LIGHT, linewidth=1.6, label=f"Start angle {p['upper_deg'] + 1:.0f}°")
    right.set(xlabel="Seconds", ylabel="Height of the lower arm's end", xlim=(0, p["duration"]))
    right.legend(loc="upper center", bbox_to_anchor=(0.5, -0.16), ncols=2)
    right.set_title("One degree of difference at the start, a different outcome", fontsize=11)

    fig.suptitle("Conceptual illustration only: a coupled system, not a model of any business",
                 x=0.02, ha="left", fontsize=12.5, fontweight="bold")
    fig.subplots_adjust(left=0.03, right=0.98, top=0.86, bottom=0.2, wspace=0.16)
    return fig


def animate(path=None):
    apply_theme()
    p = parameters()
    t, x1, y1, x2, y2 = simulate(**p)
    step = 5                                               # every 5th state: 20 frames a second
    frames = range(0, 801, step)
    fig, ax = plt.subplots(figsize=(4.8, 4.8), dpi=80)
    ax.set(xlim=(-2.2, 2.2), ylim=(-2.2, 2.2), xticks=[], yticks=[])
    ax.set_aspect("equal")
    ax.grid(visible=False)
    for spine in ax.spines.values():
        spine.set_visible(False)
    trace, = ax.plot([], [], color=CORAL, linewidth=1, alpha=0.9)
    arms, = ax.plot([], [], color=INK, linewidth=2.5, marker="o", markersize=8,
                    markerfacecolor=GOLD_LIGHT, markeredgecolor="#1d2128")
    ax.text(0.02, 0.97, "Decision (upper arm) and downstream (lower arm)", transform=ax.transAxes,
            fontsize=9, color=INK, va="top")
    ax.text(0.02, 0.02, "Conceptual illustration, not a business model", transform=ax.transAxes,
            fontsize=8, color=MUTED)
    fig.subplots_adjust(left=0.02, right=0.98, top=0.98, bottom=0.02)

    def update(i):
        start = max(0, i - 150)
        trace.set_data(x2[start:i + 1], y2[start:i + 1])
        arms.set_data([0, x1[i], x2[i]], [0, y1[i], y2[i]])
        return trace, arms

    animation = FuncAnimation(fig, update, frames=frames, interval=50, blit=True)
    path = path or CHARTS / "vis-016.gif"
    animation.save(path, writer=PillowWriter(fps=20))
    plt.close(fig)
    return path


def main():
    return finish(render(), "vis-016") + [animate()]


if __name__ == "__main__":
    main()
