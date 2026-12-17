+++
aliases = ["/fr/who/veolia-2017/"]
title = "Veolia — Treasury suite"
description = "Moving a treasury platform out of the datacenter, connecting it to banks, and keeping the flows running."
date = 2015-04-11
weight = 30

[extra]
icon = "water"
lead = "Reliability Engineer & Technical Consultant · 2015 – 2017"
+++

Technical lead supporting the hosting migration, outsourcing, and continuous operation of a mission-critical treasury management suite (Wallstreet Systems). Over those two years, the platform moved out of its legacy hosting, integrated more banking flows, and had to stay reliable throughout.

## What I did

- **Infrastructure Migration & Service Continuity**: Led the technical hosting outsourcing (HP-UX → Linux migration), built an ISO-production environment (D-1 PROD replication via RMAN scripts), configured multi-datacenter networking (MPLS link), and overhauled operations and monitoring
- **Service Migration & Automation**: Migrated BugZilla from Windows to Linux (Apache2, MySQL reconfiguration); developed Python tooling for bulk CSV transaction ingestion to streamline onboarding of new business entities
- **Critical Financial Flow Integration**: Supported back-office outsourcing (Next → Datalog: SWIFT MT940, MT101, MT210, MT300 flows), built accounting exports (XML/XSL to SAP, SAGE) and reference data exports (banks, entities, accounts), and led the FxAll rollout with Reuters and WSS
- **Release Engineering & Database Performance**: Handled development, packaging, integration, delivery, and SVN change control; tuned Oracle SQL performance (views, indexes, triggers, stored procedures) and maintained the XML banking flow framework (AFB120, MT101, MT940)

## Tech stack

- Linux, HP-UX, Windows Server 2003, Citrix
- Oracle, SQL Developer, PL/SQL
- WebLogic, WSS Suite (CMM, TRM, ACM), ActiveMQ
- SVN
- shell, Python, Perl
- SWIFT Alliance, Esiadapter, FTP
