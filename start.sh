#!/bin/bash
IMAGE="nats-web-client"
CONTAINER="nats-client"

docker rm -f $CONTAINER 2>/dev/null

docker build -t $IMAGE .

docker run -d --name $CONTAINER -p 3777:3777 --add-host=host.docker.internal:host-gateway $IMAGE

echo ""
echo "NATS Web Client rodando em http://localhost:3777"
