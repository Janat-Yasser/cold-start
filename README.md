<p align="center"><picture>
<source media="(max-width: 640px)" srcset="docs/pictures/hero-phone.svg">
<img src="docs/pictures/hero.svg" width="100%" alt="The first guests wait in the snow. A queue of guests stands outside an inn at night while only three of its windows are lit. One by one the other rooms light up and the guests go in. Every window is a container, every guest is a request.">
</picture></p>

<p align="center">
<a href="#three-ways-to-run-the-inn">Three ways to run it</a> &nbsp;
<a href="#what-came-out">What came out</a> &nbsp;
<a href="#run-it">Run it</a> &nbsp;
<a href="#two-bugs-worth-knowing-about">Two bugs</a> &nbsp;
<a href="#what-this-leaves-out">What it leaves out</a> &nbsp;
<a href="coldstart_paper.docx">The report</a>
</p>

# Serverless cold starts, simulated

When a serverless app goes quiet, its containers are thrown away. The next request has to wait for a new one: a **cold
start**. This simulator measures how often that happens when traffic comes in bursts, and what it costs to avoid it. It
is plain Python, with no cloud account and no cluster.

## Three ways to run the inn

<p align="center"><picture>
<source media="(max-width: 640px)" srcset="docs/pictures/night-phone.svg">
<img src="docs/pictures/night.svg" width="100%" alt="The bill is every lit window. The same four hours, run three ways, drawn as skylines of how many containers were alive. Lighting a room when someone knocks costs 50 container-hours, and 15.5% of guests wait when a rush starts. Keeping 20 rooms warm all night costs 96, and 8.8% wait. Watching the road and getting ready costs 54, and 15.4% wait.">
</picture></p>

- **Reactive.** A container is created only when a request finds none free. This is the baseline.
- **Keep-warm.** A fixed number is always kept running, however quiet it gets. I tried 2, 5, 10, 15, 20, 30 and 45.
- **Predictive.** It looks at the last 20 seconds of traffic, extends the trend 10 seconds ahead, and starts what it
  expects to need.

Every run is the same four hours: about one request a second, plus five bursts of 15 to 50 times that. Three arrive with
no warning and two build up over 30 to 45 seconds. A container that sits idle for five minutes is torn down.

## What came out

<p align="center"><picture>
<source media="(max-width: 640px)" srcset="docs/pictures/crowd-phone.svg">
<img src="docs/pictures/crowd.svg" width="100%" alt="You can only prepare for a crowd you can see coming. Icicles show the share of guests who wait. When a crowd builds up over 30 to 45 seconds: 4.6% if rooms are lit on a knock, 3.3% if someone watches the road, 0.8% with 20 rooms kept warm. When a crowd appears from nowhere: 10.6%, 10.6% and 6.2%.">
</picture></p>

1. **Nothing clever helps with a crowd from nowhere.** With no early sign in the traffic, prediction does no better than
   waiting for the knock. Only a large warm pool helps, and it costs two to four times as much.
2. **Prediction pays when the crowd builds up.** It cuts cold starts from 4.6% to 3.3%. That is what keeping 10
   containers warm achieves, for 54 container-hours instead of 64.
3. **Warmth can simply be bought.** With 45 containers always on, 1.2% of requests wait at the start of a rush instead
   of 15.5%, for 3.6 times the container-hours.

<details>
<summary><b>All nine policies</b></summary>
<br>

Share of requests that hit a cold start, and container-hours. Means over five seeds.

| Policy | Start of any rush (first 10 s) | While it builds up | Sudden rush (first 15 s) | Container-hours |
|---|---|---|---|---|
| Reactive | 15.5% | 4.6% | 10.6% | 50.4 |
| Keep-warm, 2 | 14.9% | 4.7% | 10.3% | 50.0 |
| Keep-warm, 5 | 15.5% | 4.9% | 10.7% | 51.0 |
| Keep-warm, 10 | 12.0% | 3.3% | 8.6% | 64.3 |
| Keep-warm, 15 | 10.0% | 2.2% | 7.0% | 79.2 |
| Keep-warm, 20 | 8.8% | 0.8% | 6.2% | 95.5 |
| Keep-warm, 30 | 4.5% | 0.1% | 3.2% | 127.2 |
| Keep-warm, 45 | 1.2% | 0.0% | 0.9% | 182.2 |
| **Predictive** | 15.4% | **3.3%** | 10.6% | 53.9 |

Over the whole four hours only about 0.6% of requests are cold in the reactive case. Almost all of the trouble sits in
the first seconds of a rush, which is why the table looks there. Standard deviations are in
[`outputs/aggregated_results.csv`](outputs/aggregated_results.csv).

</details>

<details>
<summary><b>The charts the script draws</b></summary>
<br>

| | |
|---|---|
| ![Cold-start rate by kind of traffic, for three policies](outputs/conditioned_rates.png) | ![Cost against cold starts while traffic builds up, for all nine policies](outputs/cost_frontier.png) |
| ![Containers around a burst that builds up](outputs/timeline_ramp.png) | ![Containers around a sudden burst](outputs/timeline_sudden.png) |

</details>

## Run it

```bash
pip install -r requirements.txt
python main.py       # all nine policies, five seeds each, then the four charts
```

It takes under a minute. The seeds are fixed, so you get the same numbers as above. Everything lands in `outputs/`: every
run in `raw_runs.csv`, the averages in `aggregated_results.csv`, the traffic settings in `config.json`.

## Two bugs worth knowing about

Both gave plausible, wrong numbers without raising an error.

- **The clock was too coarse.** The first version let a container serve one request per one-second tick, though a
  request takes less than a second. Cold starts looked ten times more common than they should. Requests are now handled
  at their exact time within each second.
- **The forecast needed more history than it had.** The predictive policy waited for a full 20 seconds of data. By then
  a 30-second build-up was two thirds over. It now works with whatever it has seen so far.

## What this leaves out

- Real platforms isolate tenants, run several requests in one container, and start some languages much faster than
  others. None of that is here.
- The forecast is a straight line through recent traffic, not a trained model. That keeps it easy to check, and it will
  miss daily patterns.
- The traffic is scripted, not a production trace. The difference between sudden and building bursts should carry over.
  The exact percentages belong to this setup.

The full write-up is in [`coldstart_paper.docx`](coldstart_paper.docx). The simulator is
[`src/simulate.py`](src/simulate.py).

© 2026 Janat Yasser. All rights reserved. See [LICENSE](LICENSE).
