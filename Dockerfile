# Start with an image that already contains Node.js 22
FROM node:22-bookworm-slim

# Set the working directory inside the container
WORKDIR /app

# Copy package files first
COPY package*.json ./

# Install application dependencies
RUN npm ci

# Copy the rest of the application into the container
COPY . .

# Document the port used by the application
EXPOSE 9000

# Start the AttendMe application
CMD ["npm", "start"]
