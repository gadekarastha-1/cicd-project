# Enterprise CI/CD Automation Platform

An automated CI/CD platform built using Jenkins, Docker, Ansible, GitHub Actions, and AWS EC2.

## Project Overview

This project automates application testing, Docker image creation, image publishing, and staging deployment using a Jenkins Declarative Pipeline.

It also implements health checks, versioned Docker images, manual production approval, and automatic rollback.

## Technology Stack

- **Application:** Node.js, Express
- **Version Control:** Git, GitHub
- **CI/CD:** Jenkins, GitHub Actions
- **Containerization:** Docker
- **Configuration Management:** Ansible
- **Cloud Infrastructure:** AWS EC2
- **Container Registry:** Docker Hub

## Architecture

1. Developer pushes code to GitHub.
2. GitHub Actions runs automated tests.
3. Jenkins checks out the source code.
4. Jenkins installs dependencies and runs tests.
5. Jenkins builds a versioned Docker image.
6. Docker image is pushed to Docker Hub.
7. Ansible configures the staging server.
8. Jenkins deploys the application container.
9. Health checks verify deployment.
10. Failed deployment triggers rollback to the previous working image.
11. Manual approval gate is provided before production release.

## Docker Images

Docker Hub repository:

`asgadekar/cicd-project`

Image tags:
- `build-16`
- `build-17`
- `latest`
- `rollback-backup`

## Application Endpoints

| Endpoint | Purpose |
|---|---|
| `/` | Application welcome page |
| `/health` | Application health check |

Application port: `3000`

## Jenkins Pipeline Stages

1. Checkout
2. Install Dependencies
3. Test
4. Build Docker Image
5. Push to Docker Hub
6. Ansible Deployment
7. Deploy to Staging
8. Production Approval

## Rollback Strategy

The staging deployment captures the previously running Docker image.

If the new deployment fails its health check:
- The failed container is removed.
- The previous image is restored.
- The health check is executed again.
- Jenkins marks the deployment as failed even if rollback succeeds.

## Infrastructure

- Jenkins EC2: CI/CD automation server.
- Target EC2: Staging application server.
- Docker containers run the Node.js application.
- Ansible manages staging server configuration.

## Security

- Jenkins credentials store Docker Hub and SSH credentials.
- SSH keys are excluded from Git.
- AWS security groups restrict inbound access.
- GitHub repository uses pull requests for changes.

## Project Status

- Stages 1–11: Completed.
- Stage 12: Rollback strategy tested successfully.
- Stage 13: Documentation and final verification.

## Author

Astha Gadekar