pipeline {
    agent any

    environment {
        IMAGE_NAME = 'asgadekar/cicd-project'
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
                        "$SSH_USER@172.31.0.58" '
                            set -e

                            sudo docker pull asgadekar/cicd-project:build-'${BUILD_NUMBER}'

                            sudo docker rm -f cicd-project-staging || true

                            sudo docker run -d \
                                --name cicd-project-staging \
                                --restart unless-stopped \
                                -p 3000:3000 \
                                asgadekar/cicd-project:build-'${BUILD_NUMBER}'

                            for i in $(seq 1 10); do
                                if curl -fsS http://localhost:3000/health; then
                                    echo "Staging deployment successful!"
                                    exit 0
                                fi
                                sleep 3
                            done

                            echo "Staging health check failed!"
                            exit 1
                        '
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