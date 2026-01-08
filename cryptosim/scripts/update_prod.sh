#!/bin/bash
# This script pulls and updates the repo from production on the vm
pull_repo(){
    echo "Pulling new production data"
    sudo -u vmuser git reset --hard origin/production

    echo "Installing any new dependencies"
    npm i
    
    echo "Deploying frontend service"
    sudo systemctl restart cryptosim_frontend.service
    
    echo "Deploying backend service"
    npm run prisma:generate --workspace backend
    npm run prisma:migrate --workspace backend
    sudo systemctl restart cryptosim_backend.service
}

# Run update
echo "Changing CWD"
cd /home/vmuser/cryptosim

echo "Fetching origin from repo"
sudo -u vmuser git fetch origin

if ! git diff --exit-code HEAD origin/$(git rev-parse --abbrev-ref HEAD); then
    echo "Local branch is not up-to-date."
    pull_repo
else
    echo "Local branch is already up-to-date."
fi

cd -
