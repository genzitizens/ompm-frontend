# Project Name: Owe Money Pay Money
- An application where you can share the bill with your friends
- Add the bill, the amount 
- Add person (Name & Contact Number), their share of the bill
- Take photo of the Bill and save to device 
- See past Bills with friends
- Include Current Date & Time of when the Bill was created 

#### Run metro
    npx react-native start

#### Run Emulator
  npx react-native run-android

#### Check Android DB
adb disconnect
adb kill-server
adb start-server
adb devices

##### Clean Android build
cd android
gradlew.bat clean
cd ..