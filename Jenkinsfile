
pipeline {
    agent any

    environment {
        IMAGE_NAME = 'asgadekar/cicd-project'
        BACKUP_IMAGE = 'asgadekar/cicd-project:rollback-backup'
    }

    stages {

        stage('Checkout') {
            steps {
                git branch: 'main',
                    url: 'https://github.com/gadekarastha-1/cicd-project.git'
            }
        }

        stage('Install Dependencies') {
            steps {
                sh 'npm ci'
            }
        }

        stage('Test') {
            steps {
                sh 'npm test'
            }
        }

        stage('Build Docker Image') {
            steps {
                script {
                    env.IMAGE_TAG = "build-${BUILD_NUMBER}"
                }

                sh '''
                    docker build \
                    -t ${IMAGE_NAME}:${IMAGE_TAG} \
                    -t ${IMAGE_NAME}:latest .
                '''
            }
        }

        stage('Push to Docker Hub') {
            steps {
                withCredentials([usernamePassword(
                    credentialsId: 'dockerhub-credentials',
                    usernameVariable: 'DOCKER_USER',
                    passwordVariable: 'DOCKER_PASS'
                )]) {
                    sh '''
                        echo "$DOCKER_PASS" | docker login \
                        -u "$DOCKER_USER" --password-stdin

                        docker push ${IMAGE_NAME}:${IMAGE_TAG}
                        docker push ${IMAGE_NAME}:latest

                        docker logout
                    '''
                }
            }
        }

        stage('Ansible Deployment') {
            steps {
                withCredentials([sshUserPrivateKey(
                    credentialsId: 'ansible-target-ssh',
                    keyFileVariable: 'SSH_KEY',
                    usernameVariable: 'SSH_USER'
                )]) {
                    sh '''
                        export ANSIBLE_HOST_KEY_CHECKING=False

                        ansible-playbook \
                        -i /var/lib/jenkins/ansible-project/inventory/hosts \
                        /var/lib/jenkins/ansible-project/playbooks/hello.yml \
                        --private-key "$SSH_KEY"
                    '''
                }
            }
        }

        stage('Deploy to Staging') {
            steps {
                withCredentials([sshUserPrivateKey(
                    credentialsId: 'ansible-target-ssh',
                    keyFileVariable: 'SSH_KEY',
                    usernameVariable: 'SSH_USER'
                )]) {
                    sh '''
                        ssh -i "$SSH_KEY" \
                        -o StrictHostKeyChecking=no \
                        "$SSH_USER@172.31.0.58" \
                        "NEW_IMAGE='${IMAGE_NAME}:${IMAGE_TAG}' BACKUP_IMAGE='${BACKUP_IMAGE}' bash -s" <<'REMOTE_SCRIPT'

                        set -e

                        OLD_IMAGE=$(sudo docker inspect \
                            --format='{{.Config.Image}}' \
                            cicd-project-staging 2>/dev/null || true)

                        if [ -z "$OLD_IMAGE" ]; then
                            OLD_IMAGE="$BACKUP_IMAGE"
                        fi

                        echo "Previous image: $OLD_IMAGE"
                        echo "New image: $NEW_IMAGE"

                        sudo docker pull "$NEW_IMAGE"

                        sudo docker rm -f cicd-project-staging || true

                        sudo docker run -d \
                            --name cicd-project-staging \
                            --restart unless-stopped \
                            -p 3000:3000 \
                            "$NEW_IMAGE"

                        HEALTHY=0

                        for i in $(seq 1 10); do
                            if curl -fsS http://localhost:3000/health; then
                                HEALTHY=1
                                break
                            fi
                            sleep 3
                        done

                        if [ "$HEALTHY" -eq 1 ]; then
                            echo "Staging deployment successful!"
                            exit 0
                        fi

                        echo "Deployment failed. Rolling back..."

                        sudo docker rm -f cicd-project-staging || true

                        sudo docker pull "$OLD_IMAGE"

                        sudo docker run -d \
                            --name cicd-project-staging \
                            --restart unless-stopped \
                            -p 3000:3000 \
                            "$OLD_IMAGE"

                        for i in $(seq 1 10); do
                            if curl -fsS http://localhost:3000/health; then
                                echo "Rollback successful!"
                                exit 1
                            fi
                            sleep 3
                        done

                        echo "Rollback failed!"
                        exit 1

REMOTE_SCRIPT
                    '''
                }
            }
        }

        stage('Production Approval') {
            steps {
                input message: 'Staging deployment successful. Approve production release?',
                      ok: 'Approve'
            }
        }
    }
}
