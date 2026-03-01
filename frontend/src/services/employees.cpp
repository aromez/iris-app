#include<iostream>
using namespace std;
int main(){
    string first_name;
    string last_name;
    int this_year;

    int bonus;
    cout<<"enter first name of employee"<<endl;
    cin>>first_name;
    cout<<"enter last name of employee"<<endl;
    cin>>last_name;
    cout<<"enter this year "<<endl;
    cin>>this_year;

    if(this_year<=1000){
        bonus = 25;
        
    }
    else if(this_year<=3000 && this_year>=1001){
        bonus = 50;
    }
    else if(this_year<=6000 && this_year>=3001){
        bonus = 100;
    }
    else{
        bonus = 200;

    }
    cout<<first_name<<" "<<last_name<<" :"<<bonus<<endl;

    return 0;
    






}