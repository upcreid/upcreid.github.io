+++
aliases = ["/fr/who/criteo/"]
title = "Criteo — Escalation Engineer"
description = "Last line of defense across 6–8 datacenters and ~35,000 servers: contain impact, dig to root cause, and automate."
date = 2018-02-11
weight = 20

[extra]
icon = "target"
lead = "Escalation Engineer (Incident Management) · 2018 – 2022"
stack = ["Python", "Go", "Consul", "Grafana / ELK", "Opsgenie", "Mesos"]
+++

Last line of defense for **all Criteo production** across **6–8 datacenters and ~35,000 servers**, owning business, hardware, application, and platform (SQL, NoSQL, observability) incidents at a cadence of **2–3 critical incidents and ~20 non-critical incidents per month**.

## What I did

- **Global Critical Incident Command**: Owned triage, rapid containment (*stop the flood*), and cross-functional crisis coordination across engineering, infrastructure, support, and business stakeholders to protect revenue and minimize MTTR
- **Pre-Black Friday Consul Outage (Deep RCA)**: Diagnosed a production-impacting service-discovery failure right before Black Friday by inspecting HashiCorp Consul's Git repository directly, uncovering a hardcoded limit that prevented adding new servers to a service and enabling rapid remediation
- **Production Event Timeline v1 & SRE Monitoring Board (Python)**: Built the first version of the production event timeline in Python (scraping SQL, NoSQL, and internal APIs) and developed a Python monitoring board aggregating alerts, tickets, and active incidents — later generalized and adopted by other SRE teams
- **Root Cause Analysis & L3 Engineering Support**: Investigated complex distributed failures across metrics, logs, and traces; drove blameless post-mortems, follow-up action items, and L3 diagnostic support for development teams

## Interview

I talked about this role in a [Medium article](https://medium.com/@s.lebreton/f11608526983).

## Core stack

- Python, Go, C# (.NET Core)
- Grafana, ELK / Kibana, Opsgenie, Consul
- Git, Gerrit, Chef, Mesos, Jenkins
- Kafka, Hadoop, Hive, Couchbase, Memcached, MSSQL, MariaDB
