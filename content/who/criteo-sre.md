+++
aliases = ["/fr/who/criteo-sre/"]
title = "Criteo — Software & Reliability Engineer"
description = "Building internal platforms, LLM compliance automation, and keeping ~100 production services boring at 99.9% SLO."
date = 2022-01-01
weight = 10

[extra]
icon = "target"
lead = "Senior Software & Reliability Engineer (Product SRE · Webapps) · 2022 – present"
stack = ["C# / .NET Core", "Python", "Go", "OpenSearch", "Agentic AI / LLMs", "GitOps"]
+++

Embedded within the **Criteo Webapps** scope, supporting **7 engineering teams** and **~100 production services** serving **millions of daily requests** under a **99.9% SLO**. Focused on internal platform engineering, large-scale migrations, automated compliance, and reliability tooling.

## What I built & led

- **Company-Wide Entity Compliance & LLM Auto-Fix Platform (C# / .NET Core)**: Designed and built a C# platform running **~100 automated checks** across **~900 applications, ~900 Git repositories, and ~500 APIs**, continuously improving codebase quality, API security (permissions, versioning, contracts), and ownership hygiene. Combines deterministic and **LLM-driven auto-fixes with configurable model tiering by task complexity** (e.g., verifying factual drift against existing `AGENTS.md` files and proposing human-reviewed Gerrit commits, approved LDAP permission updates, or Slack-bot-validated domain API calls)
- **OpenSearch Cluster Migration (80M SKUs, 50-min Downtime)**: Led multi-tenant and business-logic discovery, planning, script validation with the NoSQL team, and documentation to migrate an **80M-SKU OpenSearch cluster** under a strict 1-hour business downtime budget; executed live in pair with the Data team in **50 minutes**
- **Production Event Timeline Platform (C# / .NET Core + OpenSearch)**: Re-architected an earlier Python scraper into a push/pull **C# + OpenSearch** platform with a visual timeline UI (learning C# on the job), cutting time to identify root-cause changes, shortening outages, and giving incident responders a unified view across intertwined incidents
- **GitOps Self-Service Python Job Scheduler (~200 Jobs, ~100 Teams)**: Built a Python scheduler on **Apache Aurora / Mesos** automatically syncing lightweight YAML job definitions (`url`, `cron`) from Git/Gerrit, enabling self-service scheduling across **~100 teams** and **~200 jobs** without manual release overhead
- **Incident & Engineering Productivity Tooling (Python)**: Built an Opsgenie escalation resolver (mapping app, team, person, or Slack channel to the right on-call team) and a multi-source aggregator consolidating Jira, Slack, Opsgenie, and Gerrit reviews
- **Documentation-as-Data Migration**: Migrated operational metadata (runbooks, business context, ownership) out of Confluence into structured domain APIs
- **Architecture Reviews, Reliability & Mentoring**: Participated in **RFC/ADR design reviews** for 7 engineering teams, co-designed internal SRE applications collaboratively, owned SLIs/SLOs and incremental CI/CD pipelines (*boring deployments*), and mentored peers on technical presentations and simplifying complex systems

## Core stack

- C# (.NET Core), Python (Flask, Django), Go
- OpenSearch, Agentic AI / LLM workflows, Docker, Kubernetes, Terraform
- Grafana, ELK / Kibana, Opsgenie
- Git, Gerrit, Jenkins, Chef, Apache Aurora / Mesos
- Kafka, Couchbase, Memcached, MSSQL, MariaDB, Protobuf, Kerberos, LDAP
