pipeline {
    agent any

    options {
        disableConcurrentBuilds()
        buildDiscarder(logRotator(numToKeepStr: '10'))
    }

    environment {
        IMAGE = 'todo-app'
        SONAR_HOST = 'http://localhost:9000'
    }

    stages {
        stage('Tests') {
            steps {
                sh '''
                    docker run --rm --user $(id -u):$(id -g) \
                      -e HOME=/tmp -e npm_config_cache=/tmp/.npm \
                      -v "$WORKSPACE":/app -w /app node:24-alpine \
                      sh -c "npm ci && npm run test:ci"
                '''
            }
        }

        stage('Analyse SonarQube') {
            steps {
                withCredentials([string(credentialsId: 'sonar-token', variable: 'SONAR_TOKEN')]) {
                    sh '''
                        docker run --rm --network host --user $(id -u):$(id -g) \
                          -e SONAR_HOST_URL="$SONAR_HOST" -e SONAR_TOKEN="$SONAR_TOKEN" \
                          -e SONAR_USER_HOME=/usr/src/.sonar-home \
                          -v "$WORKSPACE":/usr/src sonarsource/sonar-scanner-cli
                    '''
                }
            }
        }

        stage('Image Docker') {
            steps {
                sh 'docker build -t $IMAGE:$BUILD_NUMBER -t $IMAGE:latest .'
            }
        }

        stage('Déploiement') {
            steps {
                sh '''
                    docker stop todo-app 2>/dev/null || true
                    docker rm todo-app 2>/dev/null || true
                    docker run -d --name todo-app --restart unless-stopped -p 8081:3000 \
                      -v todo-data:/etc/todos \
                      -e APP_ENV=production -e APP_COMMIT=$GIT_COMMIT \
                      $IMAGE:$BUILD_NUMBER
                '''
            }
        }

        stage('Vérification') {
            steps {
                sh '''
                    for i in $(seq 1 20); do
                      if curl -fs http://localhost:8081/health > /dev/null; then
                        echo "Application en bonne santé"
                        exit 0
                      fi
                      sleep 3
                    done
                    echo "L'application ne répond pas"
                    docker logs todo-app
                    exit 1
                '''
            }
        }
    }
}
