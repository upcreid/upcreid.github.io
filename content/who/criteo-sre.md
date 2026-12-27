+++
aliases = ["/fr/who/criteo-sre/"]
title = "Criteo — Software & Reliability Engineer"
description = "Building internal platforms, compliance automation, and keeping ~100 production services boring at 99.9% SLO."
date = 2022-01-01
weight = 10

[extra]
icon = "target"
lead = "Senior Software & Reliability Engineer (Product SRE · Webapps) · 2022 – present"
stack = ["C# / .NET Core", "Python", "Go", "OpenSearch", "GitOps", "Grafana / ELK"]
+++

Embedded within the **Criteo Webapps** scope, supporting **7 engineering teams** and **~100 production services** serving **millions of daily requests** under a **99.9% SLO**. Focused on internal platform engineering, large-scale migrations, automated compliance, and reliability tooling.

## What I built & led

- **Company-Wide Entity Compliance & Auto-Fix Platform (C# / .NET Core)**: Designed and built a C# platform running **~100 automated checks** across **~900 applications, ~900 Git repositories, and ~500 APIs** (test coverage, API/Swagger contracts, `AGENTS.md` standards, etc.), with both **deterministic and LLM-driven auto-fixes** opening Gerrit code reviews, submitting approved LDAP permission changes, and triggering domain APIs with Slack-bot validation workflows
- **OpenSearch Cluster Migration (80M SKUs, 50-min Downtime)**: Led multi-tenant and business-logic discovery, planning, script validation with the NoSQL team, and documentation to migrate an **80M-SKU OpenSearch cluster** under a strict 1-hour business downtime budget; executed live in pair with the Data team in **50 minutes**
- **Production Event Timeline Platform (C# / .NET Core + OpenSearch)**: Re-architected an earlier Python scraper into a push/pull **C# + OpenSearch** platform with a visual timeline UI, used by incident responders and Incident Management engineers to correlate production changes with incidents
- **GitOps Python Job Scheduler (~200 Jobs, ~100 Teams)**: Built a Python scheduler that automatically syncs job definitions from Git/Gerrit, running **~200 jobs** across **~100 engineering teams**
- **Incident & Engineering Productivity Tooling (Python)**: Built an Opsgenie escalation resolver (mapping app, team, person, or Slack channel to the right on-call team) and a multi-source aggregator consolidating Jira, Slack, Opsgenie, and Gerrit reviews
- **Documentation-as-Data Migration**: Migrated operational metadata (runbooks, business context, ownership) out of Confluence into structured domain APIs
- **Product Reliability & Release Engineering**: Owned SLIs/SLOs, error budgets, capacity planning, observability (Grafana, ELK/Kibana, Opsgenie), and incremental CI/CD pipelines (*boring deployments*, automated checks, fast rollbacks) across the Criteo Client API and Webapps perimeter

## Core stack

- C# (.NET Core), Python (Flask, Django), Go
- OpenSearch, Grafana, ELK / Kibana, Opsgenie
- Git, Gerrit, Jenkins, Chef, Mesos
- Kafka, Couchbase, Memcached, MSSQL, MariaDB, Protobuf
- Kerberos, LDAP
