# 1. Base Image: Python 3.12 on Debian 12 (Bookworm)
FROM python:3.12-bookworm
# 2. Set the working directory INSIDE the container
WORKDIR /ansible
# 3. Install required Linux build packages and OpenSSH client
RUN apt-get update && apt-get install -y \
    openssh-client \
    && rm -rf /var/lib/apt/lists/*    
# 4. Upgrade pip and pip install Ansible and paramiko transport backend
RUN pip install --no-cache-dir --upgrade pip && \ 
    pip install --no-cache-dir ansible && \
    pip install --no-cache-dir virl2-client && \
    pip install --no-cache-dir paramiko==4.0.0
# 5. Install the relevant Ansible collections from Ansible Galaxy
RUN ansible-galaxy collection install cisco.cml cisco.ios ansible.netcommon
# 6. Copy files or folders from the current directory (.) directly into the container's working directory
COPY . /ansible/
