```groovy
pipeline {
    agent any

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
                sh 'docker build -t asgadekar/cicd-project:latest .'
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
                        echo "$DOCKER_PASS" | docker login -u "$DOCKER_USER" --password-stdin
                        docker push asgadekar/cicd-project:latest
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

                            sudo docker pull asgadekar/cicd-project:latest

                            sudo docker rm -f cicd-project-staging || true

                            sudo docker run -d \
                                --name cicd-project-staging \
                                --restart unless-stopped \
                                -p 3000:3000 \
                                asgadekar/cicd-project:latest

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